const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const test = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
};

const root = path.resolve(__dirname, '../..');
const spriteDir = path.join(root, 'public/assets/sprites');
const { DOG_ANIMATIONS, DOG_SOURCE_ATLAS, DOG_SPRITE_FRAMES } = require('../../src/game/scenes/dogAnimationManifest.ts');

function decodePng(file) {
  const data = fs.readFileSync(file);
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${file} is a PNG`);
  let width; let height; let bitDepth; let colorType; let palette; let transparency;
  const idat = [];
  for (let offset = 8; offset < data.length;) {
    const length = data.readUInt32BE(offset);
    const type = data.toString('ascii', offset + 4, offset + 8);
    const chunk = data.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0); height = chunk.readUInt32BE(4);
      bitDepth = chunk[8]; colorType = chunk[9];
      assert.equal(chunk[12], 0, 'PNG interlace is disabled for sprite crops');
    } else if (type === 'PLTE') palette = chunk;
    else if (type === 'tRNS') transparency = chunk;
    else if (type === 'IDAT') idat.push(chunk);
    else if (type === 'IEND') break;
    offset += 12 + length;
  }

  const channels = ({ 2: 3, 3: 1, 6: 4 })[colorType];
  assert.ok(channels, `Unsupported PNG color type ${colorType} in ${file}`);
  assert.ok([4, 8].includes(bitDepth), `Unsupported PNG bit depth ${bitDepth} in ${file}`);
  const rowBytes = Math.ceil(width * channels * bitDepth / 8);
  const filterBytesPerPixel = Math.max(1, Math.ceil(channels * bitDepth / 8));
  const packed = zlib.inflateSync(Buffer.concat(idat));
  const rows = Buffer.alloc(rowBytes * height);
  for (let y = 0; y < height; y += 1) {
    const filter = packed[y * (rowBytes + 1)];
    const sourceOffset = y * (rowBytes + 1) + 1;
    for (let x = 0; x < rowBytes; x += 1) {
      const raw = packed[sourceOffset + x];
      const left = x >= filterBytesPerPixel ? rows[y * rowBytes + x - filterBytesPerPixel] : 0;
      const up = y > 0 ? rows[(y - 1) * rowBytes + x] : 0;
      const upLeft = y > 0 && x >= filterBytesPerPixel ? rows[(y - 1) * rowBytes + x - filterBytesPerPixel] : 0;
      let value = raw;
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += Math.floor((left + up) / 2);
      else if (filter === 4) value += paeth(left, up, upLeft);
      else assert.equal(filter, 0, `Unknown PNG filter ${filter}`);
      rows[y * rowBytes + x] = value & 0xff;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const out = (y * width + x) * 4;
      if (colorType === 6) {
        const i = y * rowBytes + x * 4;
        rows.copy(rgba, out, i, i + 4);
      } else if (colorType === 2) {
        const i = y * rowBytes + x * 3;
        rgba[out] = rows[i]; rgba[out + 1] = rows[i + 1]; rgba[out + 2] = rows[i + 2]; rgba[out + 3] = 255;
      } else {
        const bit = x * bitDepth;
        const byte = rows[y * rowBytes + Math.floor(bit / 8)];
        const shift = 8 - bitDepth - (bit % 8);
        const index = (byte >> shift) & ((1 << bitDepth) - 1);
        const p = index * 3;
        rgba[out] = palette[p]; rgba[out + 1] = palette[p + 1]; rgba[out + 2] = palette[p + 2];
        rgba[out + 3] = transparency?.[index] ?? 255;
      }
    }
  }
  return { width, height, rgba };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

test('dog frame crops exactly match the declared pixels in the authorized atlas', () => {
  const atlas = decodePng(path.join(root, DOG_SOURCE_ATLAS));
  const keys = new Set();
  for (const frame of DOG_SPRITE_FRAMES) {
    assert.equal(path.extname(frame.file), '.png');
    assert.ok(!keys.has(frame.key), `Duplicate dog frame key ${frame.key}`);
    keys.add(frame.key);
    const crop = decodePng(path.join(spriteDir, frame.file));
    assert.equal(crop.width, frame.source.width, `${frame.file} width matches its atlas crop`);
    assert.equal(crop.height, frame.source.height, `${frame.file} height matches its atlas crop`);
    assert.ok(frame.source.x >= 0 && frame.source.y >= 0);
    assert.ok(frame.source.x + crop.width <= atlas.width && frame.source.y + crop.height <= atlas.height);
    assert.equal(frame.origin.x, 0.5);
    assert.equal(frame.origin.y, 0.5);
    assert.equal(frame.transform, 'none');
    for (let y = 0; y < crop.height; y += 1) {
      for (let x = 0; x < crop.width; x += 1) {
        const a = ((frame.source.y + y) * atlas.width + frame.source.x + x) * 4;
        const b = (y * crop.width + x) * 4;
        assert.equal(crop.rgba[b + 3], atlas.rgba[a + 3], `${frame.file} alpha at ${x},${y}`);
        if (crop.rgba[b + 3] !== 0) {
          assert.deepEqual([...crop.rgba.subarray(b, b + 3)], [...atlas.rgba.subarray(a, a + 3)], `${frame.file} color at ${x},${y}`);
        }
      }
    }
  }
});

test('all dog animation references resolve to PNG atlas crops and no dog SVG is shipped', () => {
  const manifestKeys = new Set(DOG_SPRITE_FRAMES.map((frame) => frame.key));
  for (const [state, animation] of Object.entries(DOG_ANIMATIONS)) {
    assert.ok(animation.frames.length > 0, `${state} has an atlas frame or explicit single-frame pose`);
    assert.ok(animation.frameDurationMs > 0, `${state} has a timing value`);
    for (const key of animation.frames) assert.ok(manifestKeys.has(key), `${state} references ${key}`);
  }
  const dogSvgs = fs.readdirSync(spriteDir).filter((name) => /^dog-(sniff|jump|laugh)-\d+\.svg$/i.test(name));
  assert.deepEqual(dogSvgs, []);
  const sourceFiles = fs.readdirSync(path.join(root, 'src/game/scenes')).filter((name) => name.endsWith('.ts'));
  const sourceText = sourceFiles.map((name) => fs.readFileSync(path.join(root, 'src/game/scenes', name), 'utf8')).join('\n');
  assert.doesNotMatch(sourceText, /dog-(?:sniff|jump|laugh)-\d+\.svg/i);
});
