// Project the bundled longitude/latitude texture onto a sphere in one draw call.
const vertexSource = `
attribute vec2 position;
varying mediump vec2 screen;
void main() {
  screen = position;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentSource = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying mediump vec2 screen;
uniform sampler2D surface;
uniform vec3 tint;
uniform float longitude;
uniform float approach;
uniform float tilt;
uniform float rings;
uniform float sun;
const float PI = 3.14159265;
void main() {
  vec2 p = screen * mix(1.17, 2.21, rings) / (1.0 + 0.065 * approach);
  float radius = length(p);
  float z = sqrt(max(0.0, 1.0 - dot(p,p)));
  vec3 normal = vec3(p,z);
  float roll = tilt + 0.07 * approach;
  vec2 equator = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * p;
  // The north pole tips slightly towards the viewer.
  vec3 local = vec3(equator.x, 0.940 * equator.y + 0.341 * z, -0.341 * equator.y + 0.940 * z);
  vec2 uv = vec2(fract(0.52 + atan(local.x, local.z) / (2.0 * PI) + longitude),
                 0.5 - asin(clamp(local.y,-1.0,1.0)) / PI);
  vec3 toLight = normalize(vec3(-0.80, 0.54, 0.54 + approach * 0.26));
  float light = dot(normal, toLight);
  vec3 day = texture2D(surface, uv).rgb;
  float diffuse = smoothstep(-0.16, 0.94, light);
  vec3 rgb = day * mix(0.073 + 1.04 * pow(diffuse, 0.7), 1.10, sun);
  rgb += tint * pow(1.0-z, 3.8) * (0.06 + 0.46 * diffuse);
  float alpha = 1.0 - smoothstep(0.994, 1.0, radius);
  if (radius > 1.0) {
    rgb = tint;
    alpha = 0.15 * exp(-38.0 * (radius - 1.0)) * (0.35 + 0.65 * diffuse);
  }
  if (rings > 0.5) {
    float ringZ = -equator.y * 0.940 / 0.341;
    float r = length(vec3(p,ringZ));
    if (r > 1.20 && r < 2.12 && (radius > 1.0 || ringZ > z)) {
      float band = 0.72 + 0.08 * sin(r * 60.0) + 0.03 * cos(r * 112.0);
      float gap = smoothstep(0.013, 0.038, abs(r - 1.86));
      float opacity = smoothstep(1.20,1.45,r) * (1.0 - smoothstep(2.08,2.12,r)) * gap * 0.90;
      vec3 ringColor = mix(vec3(0.64,0.53,0.42),vec3(0.95,0.88,0.73),band) * band;
      vec3 ringPoint = vec3(p,ringZ);
      float along = min(0.0, dot(ringPoint,toLight));
      ringColor *= mix(0.30, 1.0, smoothstep(0.92,1.06,length(ringPoint - along * toLight)));
      rgb = mix(rgb * alpha, ringColor, opacity);
      alpha = opacity + alpha * (1.0 - opacity);
      rgb /= max(alpha, 0.001);
    }
  }
  gl_FragColor = vec4(rgb,alpha);
}`;

export interface GlobeCanvas extends HTMLCanvasElement {
  createImage?: () => HTMLImageElement;
  requestAnimationFrame?: (callback: FrameRequestCallback) => number;
  cancelAnimationFrame?: (handle: number) => void;
}

export function createPlanetRenderer(canvas: GlobeCanvas) {
  const context = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!context) return;
  const gl = context;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  let frame: number | undefined;
  const schedule = canvas.requestAnimationFrame?.bind(canvas) ??
    ((callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 16) as unknown as number);
  const cancel = canvas.cancelAnimationFrame?.bind(canvas) ?? clearTimeout;

  function stop() {
    if (frame !== undefined) cancel(frame);
    frame = undefined;
  }
  function dispose() {
    stop();
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  if (!program || !buffer || !texture) { dispose(); return; }
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(type);
    if (!shader) { dispose(); return; }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); dispose(); return; }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { dispose(); return; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const tintLocation = gl.getUniformLocation(program, "tint");
  const ringLocation = gl.getUniformLocation(program, "rings");
  const sunLocation = gl.getUniformLocation(program, "sun");
  const tiltLocation = gl.getUniformLocation(program, "tilt");
  const longitude = gl.getUniformLocation(program, "longitude");
  const approach = gl.getUniformLocation(program, "approach");
  let angle = 0, lift = 0, direction = 1;

  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(longitude, angle);
    gl.uniform1f(approach, lift);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function setSurface(image: HTMLImageElement, id: string, color: string) {
    stop();
    if (gl.isContextLost?.()) throw new Error("Planet canvas context lost");
    angle = id === "earth" ? 0.09 : 0;
    lift = 0;
    direction = id === "venus" || id === "uranus" ? -1 : 1;
    const tint = parseInt(color.slice(1), 16);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.uniform3f(tintLocation, (tint >> 16) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255);
    gl.uniform1f(ringLocation, id === "saturn" ? 1 : 0);
    gl.uniform1f(sunLocation, id === "sun" ? 1 : 0);
    gl.uniform1f(tiltLocation, id === "uranus" ? 1.25 : id === "jupiter" ? 0.055 : 0.30);
    draw();
  }
  function spin() {
    stop();
    const from = angle % 1, initialLift = lift, started = Date.now();
    const step = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - started) / 1900));
      angle = from + direction * t * t * (3 - 2 * t);
      const remainingLift = initialLift * (1 - t);
      lift = remainingLift + (1 - remainingLift) * Math.sin(Math.PI * t);
      draw();
      frame = t < 1 ? schedule(step) : undefined;
    };
    step();
  }
  return { setSurface, spin, stop, draw, dispose };
}
