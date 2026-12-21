/* TIDEWATER — a tiny procedural underwater soundscape.
   No audio files: filtered noise, a slow swell and bubble droplets are synthesised
   with the Web Audio API only after the visitor enables sound. */
(function () {
  "use strict";

  class AmbientAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseSource = null;
      this.noiseGain = null;
      this.bubbleTimer = 0;
      this.enabled = false;
      this.pageVisible = true;
      this.built = false;
    }

    _build() {
      if (this.built) return;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      try {
        this.ctx = new AudioCtor();
      } catch (err) {
        this.ctx = null;
        return;
      }
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(ctx.destination);

      // A looping bed of soft brown noise, filtered down to a deep-room rumble.
      const seconds = 4;
      const buffer = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const data = buffer.getChannelData(channel);
        let last = 0;
        for (let i = 0; i < data.length; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.018 * white) / 1.018;
          data[i] = last * 3.2;
        }
      }
      this.noiseSource = ctx.createBufferSource();
      this.noiseSource.buffer = buffer;
      this.noiseSource.loop = true;

      this.noiseFilter = ctx.createBiquadFilter();
      this.noiseFilter.type = "lowpass";
      this.noiseFilter.frequency.value = 420;
      this.noiseFilter.Q.value = 0.55;

      // Water has a faint, airier hiss above the low rumble.
      this.airFilter = ctx.createBiquadFilter();
      this.airFilter.type = "bandpass";
      this.airFilter.frequency.value = 1250;
      this.airFilter.Q.value = 0.62;
      this.airGain = ctx.createGain();
      this.airGain.gain.value = 0.055;

      this.noiseGain = ctx.createGain();
      this.noiseGain.gain.value = 0.82;

      // Slow (very slow) swell in the low-pass cutoff makes the bed breathe.
      this.lfo = ctx.createOscillator();
      this.lfo.type = "sine";
      this.lfo.frequency.value = 0.072;
      this.lfoGain = ctx.createGain();
      this.lfoGain.gain.value = 105;
      this.lfo.connect(this.lfoGain);
      this.lfoGain.connect(this.noiseFilter.frequency);

      this.noiseSource.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.master);

      this.noiseSource.connect(this.airFilter);
      this.airFilter.connect(this.airGain);
      this.airGain.connect(this.master);

      this.noiseSource.start(0);
      this.lfo.start(0);
      this.built = true;
    }

    _rampMaster(value, seconds) {
      if (!this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
      this.master.gain.exponentialRampToValueAtTime(Math.max(value, 0.0001), now + seconds);
    }

    async setEnabled(on) {
      this.enabled = !!on;
      if (!on) {
        this._stopBubbles();
        if (this.ctx) {
          this._rampMaster(0, 0.3);
          const ctx = this.ctx;
          window.setTimeout(() => {
            if (!this.enabled && ctx.state === "running") ctx.suspend().catch(() => {});
          }, 520);
        }
        return;
      }

      this._build();
      if (!this.ctx) return;
      try {
        if (this.ctx.state === "suspended") await this.ctx.resume();
      } catch (err) {
        // Autoplay policies can still refuse; the next gesture will try again.
      }
      if (!this.enabled) return;
      this._rampMaster(0.68, 1.5);
      this._scheduleBubbles();
    }

    setPageVisible(visible) {
      this.pageVisible = visible;
      if (!this.ctx || !this.enabled) return;
      if (visible) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        this._rampMaster(0.68, 1.2);
        this._scheduleBubbles();
      } else {
        this._stopBubbles();
        this._rampMaster(0, 0.35);
      }
    }

    _stopBubbles() {
      if (this.bubbleTimer) {
        window.clearTimeout(this.bubbleTimer);
        this.bubbleTimer = 0;
      }
    }

    _scheduleBubbles() {
      this._stopBubbles();
      if (!this.enabled || !this.pageVisible) return;
      const delay = 2600 + Math.random() * 4200;
      this.bubbleTimer = window.setTimeout(() => {
        this.bubbleTimer = 0;
        if (this.enabled && this.pageVisible) {
          this._bubbleCluster();
          this._scheduleBubbles();
        }
      }, delay);
    }

    _bubbleCluster() {
      if (!this.ctx || this.ctx.state !== "running") return;
      const count = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        this._bubble(0.08 + i * (0.09 + Math.random() * 0.06));
      }
    }

    _bubble(offset) {
      const ctx = this.ctx;
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = 380 + Math.random() * 480;
      osc.type = "sine";
      osc.frequency.setValueAtTime(start, now);
      osc.frequency.exponentialRampToValueAtTime(start * (1.55 + Math.random() * 0.65), now + 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.013 + Math.random() * 0.012, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15 + Math.random() * 0.07);
      let last = gain;
      if (ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.random() * 1.2 - 0.6;
        gain.connect(panner);
        last = panner;
      }
      osc.connect(gain);
      last.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.32);
    }

    /* Soft, low-volume feedback for a food pellet or a curious fish. */
    plip(strength) {
      if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const amount = Math.max(0.35, Math.min(1, strength == null ? 1 : strength));
      for (let i = 0; i < 2; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = 460 + i * 140 + Math.random() * 80;
        const t = now + i * 0.06;
        osc.type = "sine";
        osc.frequency.setValueAtTime(start, t);
        osc.frequency.exponentialRampToValueAtTime(start * 1.9, t + 0.08);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.032 * amount, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.22);
      }
    }
  }

  window.Tidewater = window.Tidewater || {};
  window.Tidewater.AmbientAudio = AmbientAudio;
})();
