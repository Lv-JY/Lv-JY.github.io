// The two 768 × 512 illustrations are synthetic. Sample the common interior
// at integer offsets so changing the slider never introduces padded pixels.
async function setupLab() {
  const day = document.querySelector('#day');
  const night = document.querySelector('#night');
  const canvas = document.querySelector('.stage canvas');
  const ctx = canvas.getContext('2d');
  const controls = document.querySelector('#blend');
  const offset = controls.querySelector('#offset');
  const weight = controls.querySelector('#weight');
  const zoom = document.querySelector('#zoom');
  const hint = document.querySelector('#lab-message');
  const margin = Number(offset.max);

  await Promise.all([day.decode(), night.decode()]);
  const source = document.createElement('canvas');
  source.width = canvas.width + margin * 2;
  source.height = canvas.height;
  const reader = source.getContext('2d', { willReadFrequently: true });
  function pixels(image) {
    reader.drawImage(image, 0, 0, source.width, source.height);
    return reader.getImageData(0, 0, source.width, source.height).data;
  }

  const a = pixels(day);
  const b = pixels(night);
  const result = ctx.createImageData(canvas.width, canvas.height);
  const out = result.data;
  function render() {
    const shift = Number(offset.value);
    const alpha = Number(weight.value);
    const same = controls.elements.pair.value === 'same';
    const second = same ? a : b;
    // Positive offset shifts the second image to the right.
    for (let y = 0, k = 0; y < canvas.height; y++) {
      let i = 4 * (y * source.width + margin);
      for (let x = 0; x < canvas.width; x++, i += 4) {
        for (let c = 0; c < 3; c++) {
          out[k++] = ((100 - alpha) * a[i + c] + alpha * second[i + c - 4 * shift]) / 100;
        }
        out[k++] = 255;
      }
    }
    ctx.putImageData(result, 0, 0);
    controls.querySelector('#dx').value = (shift > 0 ? '+' : '') + shift + ' px';
    controls.querySelector('#mix').value = alpha + '%';
    offset.setAttribute('aria-valuetext', shift + ' 像素');
    weight.setAttribute('aria-valuetext', alpha + '%');

    let note = '两层图的塔檐错开了。把偏移调回 0，轮廓会重新重合。';
    if (!same) note = '试试把偏移归零。两幅插画的亮度和局部纹理不同，改变权重仍会影响画面。';
    else if (!shift) note = '两张相同的图已对齐。这时改变权重，画面也会保持不变。';
    if (alpha === 0) note = '现在只显示第一幅日景，移动第二幅图不会影响画面。';
    if (alpha === 100) note = '现在只显示第二幅图。调低权重，才能同时看到两层。';
    if (hint.textContent !== note) hint.textContent = note;
  }

  function setZoom(on) {
    zoom.setAttribute('aria-pressed', String(on));
    zoom.textContent = on ? '查看全图' : '放大塔檐';
    canvas.classList.toggle('zoomed', on);
  }
  let pending = 0;
  function update() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(render);
  }
  controls.addEventListener('input', update);
  controls.addEventListener('reset', () => {
    setZoom(false);
    update();
  });
  controls.querySelector('#align').onclick = () => {
    offset.value = 0;
    update();
  };
  zoom.onclick = () => setZoom(!canvas.classList.contains('zoomed'));
  render();
  day.hidden = true;
  canvas.hidden = controls.hidden = zoom.hidden = false;
}

setupLab().catch(() => {
  document.querySelector('#lab-message').textContent = '互动图暂时无法加载。请联网刷新或继续阅读下方笔记。';
});
