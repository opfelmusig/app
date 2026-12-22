//! Convert on the decoder worker so Rodio's mixer never needs linear resampling.
use anyhow::Result;
use rodio::{SampleRate, Source};
use rubato::{audioadapter_buffers::direct::InterleavedSlice, Fft, FixedSync, Indexing, Resampler};
use std::iter::Fuse;

const PACKET_FRAMES: usize = 2048;

/// One continuous stream per track, seek, or output device change.
pub struct PacketReader<S> {
    source: Fuse<S>,
    channels: usize,
    converter: Option<Fft<f32>>,
    input: Vec<f32>,
    delay: usize,
    frames_read: u64,
    frames_sent: u64,
}

impl<S: Source> PacketReader<S> {
    pub fn new(source: S, output_rate: SampleRate) -> Result<Self> {
        let channels = usize::from(source.channels().get());
        let input_rate = source.sample_rate();
        let converter = if input_rate == output_rate {
            None
        } else {
            Some(Fft::new(
                input_rate.get() as usize,
                output_rate.get() as usize,
                PACKET_FRAMES,
                channels,
                FixedSync::Input,
            )?)
        };
        Ok(Self {
            source: source.fuse(),
            channels,
            delay: converter.as_ref().map_or(0, Resampler::output_delay),
            converter,
            input: Vec::new(),
            frames_read: 0,
            frames_sent: 0,
        })
    }

    /// An empty packet signals EOF only after the filter tail has drained.
    pub fn read(&mut self) -> Result<Vec<f32>> {
        let channels = self.channels;
        let Some(converter) = &mut self.converter else {
            return Ok(self
                .source
                .by_ref()
                .take(PACKET_FRAMES * channels)
                .collect());
        };

        loop {
            self.input.clear();
            self.input
                .extend(self.source.by_ref().take(PACKET_FRAMES * channels));
            let frames = self.input.len() / channels;
            self.frames_read += frames as u64;

            // Round once over the stream, never per packet. At EOF feed silence
            // until all real frames have emerged, without queuing any padding.
            let target = (self.frames_read as f64 * converter.resample_ratio()).round() as u64;
            if frames == 0 && self.frames_sent == target {
                return Ok(Vec::new());
            }
            let input = InterleavedSlice::new(&self.input, channels, frames)?;
            let indexing = Indexing::new().partial_len(frames);
            let mut samples = converter.process(&input, Some(&indexing))?.take_data();

            let skip = self.delay.min(samples.len() / channels);
            samples.drain(..skip * channels);
            self.delay -= skip;
            samples.truncate((target - self.frames_sent) as usize * channels);
            if !samples.is_empty() {
                self.frames_sent += (samples.len() / channels) as u64;
                return Ok(samples);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use rodio::buffer::SamplesBuffer;
    use std::f64::consts::TAU;

    fn convert(input: Vec<f32>, channels: u16, from: u32, to: u32) -> Vec<f32> {
        let source = SamplesBuffer::new(
            channels.try_into().unwrap(),
            from.try_into().unwrap(),
            input,
        );
        let mut reader = PacketReader::new(source, to.try_into().unwrap()).unwrap();
        let mut output = Vec::new();
        loop {
            let packet = reader.read().unwrap();
            if packet.is_empty() {
                return output;
            }
            assert_eq!(packet.len() % usize::from(channels), 0);
            output.extend(packet);
        }
    }

    #[test]
    fn matching_rates_preserve_samples() {
        let samples: Vec<_> = (0..PACKET_FRAMES + 3).map(|i| i as f32).collect();
        assert_eq!(convert(samples.clone(), 1, 44100, 44100), samples);
    }

    #[test]
    fn trims_delay_and_drains_full_and_partial_packets() {
        for (from, to) in [(44100, 48000), (48000, 44100)] {
            for frames in [1, PACKET_FRAMES - 1, PACKET_FRAMES, PACKET_FRAMES * 3 + 17] {
                let mut input = vec![0.; 2 * frames];
                input[0] = 1.;
                input[2 * frames - 1] = 1.;
                let output = convert(input, 2, from, to);
                let expected = (frames as f64 * to as f64 / from as f64).round() as usize;
                assert_eq!(output.len(), 2 * expected);
                assert!(output[0] > 0.5);
                assert!(*output.last().unwrap() > 0.5);
            }
        }
    }

    #[test]
    fn high_tone_stays_clean_across_packet_boundaries() {
        // Linear interpolation creates a 14.85 kHz image of this 18.75 kHz tone.
        let tone = |i: usize, rate: f64| (TAU * 18750. * i as f64 / rate).sin() as f32;
        let input = (0..44100).map(|i| tone(i, 44100.)).collect();
        let output = convert(input, 1, 44100, 48000);
        assert_eq!(output.len(), 48000);
        // Exclude the filter transients at the ends of the track.
        let error = (512..48000 - 512)
            .map(|i| (output[i] - tone(i, 48000.)).abs())
            .fold(0.0, f32::max);
        assert!(error < 0.001, "peak error {error}");
    }
}
