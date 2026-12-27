// An A4 page with a single, high-resolution RGB JPEG. Binary offsets use bytes.
export function cardPDF(jpeg, width, height) {
  const values = [],
    offsets = [],
    encoder = new TextEncoder();
  let pos = 0;
  function add(val) {
    const data = typeof val === 'string' ? encoder.encode(val) : val;
    values.push(data);
    pos += data.byteLength;
  }
  function object(id, body, stream) {
    offsets[id] = pos;
    add(id + ' 0 obj\n' + body);
    if (stream) {
      add('\nstream\n');
      add(stream);
      add('\nendstream');
    }
    add('\nendobj\n');
  }
  add('%PDF-1.4\n%PocketLesson\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(
    3,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Pass 5 0 R >> >> /Contents 4 0 R >>',
  );
  const w = 302,
    h = Number(((w * height) / width).toFixed(2));
  const content = encoder.encode(
    'q\n' + w + ' 0 0 ' + h + ' ' + (595 - w) / 2 + ' ' + (800 - h) + ' cm\n/Pass Do\nQ\n',
  );
  object(4, '<< /Length ' + content.length + ' >>', content);
  object(
    5,
    '<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width ' +
      width +
      ' /Height ' +
      height +
      ' /Filter /DCTDecode /Length ' +
      jpeg.byteLength +
      ' >>',
    jpeg,
  );
  const xref = pos;
  add('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) add(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
  add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(values, { type: 'application/pdf' });
}
