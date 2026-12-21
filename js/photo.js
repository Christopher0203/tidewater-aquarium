/* TIDEWATER v6.0.0 — 清溪游速篇
   WebGL2 photographic pipeline.

   The Canvas 2D scene is uploaded once per frame as a texture into a full-screen
   GLSL shader. The shader adds the camera-like layers that a flat canvas cannot:
   a lens/water micro-refraction, shallow depth-of-field, soft highlight bloom,
   chromatic edge fringing, an ACES filmic curve, split-toning, vignette and
   live grain. This is a screen-space photographic experiment rather than a true
   3D geometry engine; the hand-drawn scene stays underneath for the "手绘" mode. */
(function () {
  "use strict";

  const VERTEX = [
    "#version 300 es",
    "in vec2 a_pos;",
    "out vec2 vUv;",
    "void main(){ vUv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }"
  ].join("\n");

  const FRAGMENT = [
    "#version 300 es",
    "precision highp float;",
    "in vec2 vUv;",
    "uniform sampler2D u_scene;",
    "uniform vec2 u_res;",
    "uniform float u_time;",
    "uniform float u_night;",
    "out vec4 outColor;",
    "",
    "float hash12(vec2 p){",
    "  vec3 p3 = fract(vec3(p.xyx) * 0.1031);",
    "  p3 += dot(p3, p3.yzx + 33.33);",
    "  return fract((p3.x + p3.y) * p3.z);",
    "}",
    "vec3 sceneAt(vec2 uv){ return texture(u_scene, uv).rgb; }",
    "vec3 aces(vec3 x){",
    "  // ACES approximating filmic curve — keeps bright water highlights gentle.",
    "  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);",
    "}",
    "",
    "void main(){",
    "  float aspect = u_res.x / u_res.y;",
    "  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);",
    "  vec2 pc = uv - 0.5;",
    "  float r2 = dot(pc, pc);",
    "  // Very light barrel distortion — a lens rather than a flat screenshot.",
    "  vec2 lensUv = 0.5 + pc * (1.0 + 0.012 * r2 * 4.0);",
    "",
    "  // Slow underwater refraction. Kept tiny so text-like highlights stay crisp.",
    "  float w1 = sin(lensUv.y * 43.0 + u_time * 0.42 + sin(lensUv.x * 18.0 + u_time * 0.27) * 1.4);",
    "  float w2 = sin(lensUv.x * 27.0 - u_time * 0.33 + lensUv.y * 17.0);",
    "  vec2 baseUv = lensUv + vec2(w1 * 0.00042 + w2 * 0.00018, w1 * 0.00022 + w2 * 0.00036);",
    "",
    "  vec2 fc = (uv - vec2(0.5, 0.53)) * vec2(aspect, 1.0);",
    "  float r = length(fc);",
    "  float edge = smoothstep(0.26, 0.84, r);",
    "  float topSoft = (1.0 - smoothstep(0.0, 0.26, uv.y)) * 0.0004;",
    "  float coc = 0.00018 + 0.0017 * edge + topSoft;",
    "  float seed = hash12(floor(uv * u_res * 0.5)) * 6.2831853;",
    "",
    "  // Shallow depth of field: concentric golden-angle taps, centre-weighted.",
    "  vec3 col = vec3(0.0);",
    "  float tw = 0.0;",
    "  for (int i = 0; i < 8; i++) {",
    "    float fi = float(i);",
    "    float a = fi * 2.3999632 + seed;",
    "    float rr = sqrt((fi + 0.5) / 8.0);",
    "    vec2 off = vec2(cos(a) / aspect, sin(a)) * coc * rr;",
    "    float w = 1.0 - 0.28 * rr;",
    "    col += sceneAt(baseUv + off) * w;",
    "    tw += w;",
    "  }",
    "  col /= tw;",
    "  col = mix(col, sceneAt(baseUv), 0.2);",
    "",
    "  // Subtle lateral chromatic fringe, stronger toward the corners.",
    "  vec2 dir = normalize(fc + vec2(1e-5));",
    "  float ca = 0.00025 + 0.0008 * edge;",
    "  col.r = mix(col.r, sceneAt(baseUv + dir * ca).r, 0.6);",
    "  col.b = mix(col.b, sceneAt(baseUv - dir * ca).b, 0.6);",
    "",
    "  // Soft bloom: only bright pixels (fish scales, sunlight, lure) feed the halo.",
    "  vec3 bloom = vec3(0.0);",
    "  for (int i = 0; i < 6; i++) {",
    "    float fi = float(i);",
    "    float a = fi * 2.3999632 + 1.2;",
    "    float rr = 0.012 + 0.011 * fract(sin(fi * 12.9898 + seed) * 43758.5453);",
    "    vec2 off = vec2(cos(a) / aspect, sin(a)) * rr;",
    "    vec3 s = sceneAt(baseUv + off);",
    "    float br = max(s.r, max(s.g, s.b));",
    "    bloom += s * smoothstep(0.69, 0.98, br);",
    "  }",
    "  bloom /= 6.0;",
    "  col += bloom * vec3(1.0, 0.82, 0.58) * 0.18;",
    "",
    "  // Filmic tone mapping and gentle teal / amber split-toning.",
    "  col *= 0.83;",
    "  col = aces(max(col, 0.0));",
    "  col = pow(max(col, 0.0), vec3(1.055));",
    "  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));",
    "  col = mix(vec3(lum), col, 1.12);",
    "  col += vec3(0.010, 0.006, -0.006) * smoothstep(0.5, 0.95, lum);",
    "  col += vec3(-0.005, 0.002, 0.009) * (1.0 - smoothstep(0.0, 0.38, lum));",
    "  col = mix(col, col * vec3(0.93, 0.98, 1.06) + vec3(0.0, 0.005, 0.012), u_night * 0.45);",
    "",
    "  // Cool water haze from the surface; a whisper of warm sunlight.",
    "  float nearTop = 1.0 - smoothstep(0.0, 0.72, uv.y);",
    "  col += vec3(1.0, 0.86, 0.58) * nearTop * nearTop * 0.008 * (1.0 - u_night * 0.5);",
    "  col += vec3(-0.003, 0.003, 0.006) * nearTop * 0.5;",
    "",
    "  // Vignette and breathing live grain (static 2D grain is already under it).",
    "  float v = smoothstep(0.33, 0.96, r);",
    "  col *= 1.0 - 0.31 * v;",
    "  float g = hash12(gl_FragCoord.xy + floor(u_time * 22.0) * 7.31);",
    "  col += (g - 0.5) * 0.018;",
    "  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
    "}"
  ].join("\n");

  class PhotoRenderer {
    constructor(outputCanvas) {
      this.canvas = outputCanvas;
      this.gl = null;
      this.available = false;
      this.enabled = false;
      this.error = "";
      this.onLost = null;
      this.program = null;
      this.texture = null;
      this.uniforms = null;
      this.vao = null;
      this._timedOut = false;
      try {
        const gl = outputCanvas.getContext("webgl2", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          premultipliedAlpha: false,
          powerPreference: "high-performance"
        });
        if (!gl) return;
        this.gl = gl;
        this._init();
      } catch (err) {
        this.available = false;
        this.error = err && err.message ? err.message : String(err);
        PhotoRenderer.lastError = this.error;
      }
    }

    _compile(type, source) {
      const gl = this.gl;
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error("WebGL shader compile failed: " + info);
      }
      return shader;
    }

    _init() {
      const gl = this.gl;
      const vs = this._compile(gl.VERTEX_SHADER, VERTEX);
      const fs = this._compile(gl.FRAGMENT_SHADER, FRAGMENT);
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.bindAttribLocation(program, 0, "a_pos");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error("WebGL program link failed: " + gl.getProgramInfoLog(program));
      }
      this.program = program;
      this.uniforms = {
        scene: gl.getUniformLocation(program, "u_scene"),
        res: gl.getUniformLocation(program, "u_res"),
        time: gl.getUniformLocation(program, "u_time"),
        night: gl.getUniformLocation(program, "u_night")
      };
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      this.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.clearColor(0.012, 0.055, 0.06, 1.0);

      this.canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        this.available = false;
        this.enabled = false;
        if (this.onLost) this.onLost();
      }, false);
      this.available = true;
    }

    resize(cssW, cssH) {
      if (!this.gl) return;
      // Rendering the photographic pass at up to 1.5x keeps the filmic softness
      // while saving fill-rate on phones. The 2D source canvas keeps its full DPR.
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1300000 / Math.max(1, cssW * cssH)));
      const w = Math.max(2, Math.round(cssW * ratio));
      const h = Math.max(2, Math.round(cssH * ratio));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.gl.viewport(0, 0, w, h);
    }

    render(time, sourceCanvas, night) {
      if (!this.available || !this.enabled || !this.gl || !sourceCanvas || !sourceCanvas.width) return;
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
      gl.uniform1i(this.uniforms.scene, 0);
      gl.uniform2f(this.uniforms.res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.uniforms.time, time);
      gl.uniform1f(this.uniforms.night, night || 0);
      gl.bindVertexArray(this.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }
  }

  PhotoRenderer.isSupported = function () {
    try {
      const c = document.createElement("canvas");
      return !!c.getContext("webgl2");
    } catch (err) {
      return false;
    }
  };

  window.Tidewater = window.Tidewater || {};
  window.Tidewater.PhotoRenderer = PhotoRenderer;
})();
