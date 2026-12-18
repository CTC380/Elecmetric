#!/usr/bin/env python3
"""Independent vectors for Mode 03 (File to Base64 / Base64 to File). The sample files are produced by real libraries (Pillow, zipfile, gzip, bz2, lzma, wave, struct), so the
signature checks run against genuine files, and the expected type is the type the library wrote. Large-data checks use SHA-256 of Python's base64 output.
Run: python3 tests/gen_b64_file_vectors.py   (writes tests/b64_file_vectors.json; seeded)"""
import base64, bz2, gzip, hashlib, io, json, lzma, os, random, struct, wave, zipfile
from PIL import Image
R = random.Random(20261206)
F = []
def add(label, data, kind, name, mime, ext): F.append({'label': label, 'hex': data.hex(), 'kind': kind, 'name': name, 'mime': mime, 'ext': ext})
def img(fmt, size=(9, 7), mode='RGB', **kw):
    b = io.BytesIO(); Image.new(mode, size, (200, 30, 90) if mode == 'RGB' else 128).save(b, fmt, **kw); return b.getvalue()
add('png', img('PNG'), 'binary', 'PNG image', 'image/png', 'png'); add('png rgba', img('PNG', mode='RGBA'), 'binary', 'PNG image', 'image/png', 'png')
add('jpeg', img('JPEG'), 'binary', 'JPEG image', 'image/jpeg', 'jpg'); add('gif', img('GIF', mode='P'), 'binary', 'GIF image', 'image/gif', 'gif'); add('bmp', img('BMP'), 'binary', 'BMP image', 'image/bmp', 'bmp')
add('webp', img('WEBP'), 'binary', 'WebP image', 'image/webp', 'webp'); add('tiff', img('TIFF'), 'binary', 'TIFF image', 'image/tiff', 'tif'); add('ico', img('ICO', size=(16, 16)), 'binary', 'ICO icon', 'image/x-icon', 'ico')
add('pdf', b'%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n', 'binary', 'PDF document', 'application/pdf', 'pdf')
def zipof(members, first=None):
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w', zipfile.ZIP_DEFLATED) as z:
        if first: z.writestr(zipfile.ZipInfo(first[0]), first[1], compress_type=zipfile.ZIP_STORED)
        for k, v in members: z.writestr(k, v)
    return b.getvalue()
add('zip', zipof([('a.txt', 'hello'), ('dir/b.txt', 'world')]), 'binary', 'ZIP archive', 'application/zip', 'zip')
add('docx', zipof([('[Content_Types].xml', '<Types/>'), ('word/document.xml', '<w:document/>')]), 'binary', 'Word document (DOCX)', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx')
add('xlsx', zipof([('[Content_Types].xml', '<Types/>'), ('xl/workbook.xml', '<workbook/>')]), 'binary', 'Excel workbook (XLSX)', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx')
add('pptx', zipof([('[Content_Types].xml', '<Types/>'), ('ppt/presentation.xml', '<p/>')]), 'binary', 'PowerPoint presentation (PPTX)', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'pptx')
add('odt', zipof([('content.xml', '<office/>')], first=('mimetype', 'application/vnd.oasis.opendocument.text')), 'binary', 'OpenDocument text (ODT)', 'application/vnd.oasis.opendocument.text', 'odt')
add('ods', zipof([('content.xml', '<office/>')], first=('mimetype', 'application/vnd.oasis.opendocument.spreadsheet')), 'binary', 'OpenDocument spreadsheet (ODS)', 'application/vnd.oasis.opendocument.spreadsheet', 'ods')
add('jar', zipof([('META-INF/MANIFEST.MF', 'Manifest-Version: 1.0\n'), ('A.class', 'x')]), 'binary', 'Java archive (JAR)', 'application/java-archive', 'jar')
big = zipof([('[Content_Types].xml', '<Types/>')] + [('pad/%d.bin' % i, os.urandom(1) * 3000) for i in range(30)] + [('word/document.xml', '<w:document/>')])
add('docx with names only in the central directory tail', big, 'binary', 'Word document (DOCX)', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx')
add('gzip', gzip.compress(b'hello world' * 10), 'binary', 'GZIP data', 'application/gzip', 'gz'); add('bzip2', bz2.compress(b'hello world' * 10), 'binary', 'BZip2 data', 'application/x-bzip2', 'bz2'); add('xz', lzma.compress(b'hello world' * 10, format=lzma.FORMAT_XZ), 'binary', 'XZ data', 'application/x-xz', 'xz')
w = io.BytesIO()
with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(8000); f.writeframes(b'\x00\x01' * 50)
add('wav', w.getvalue(), 'binary', 'WAV audio', 'audio/wav', 'wav')
add('mp3 id3', b'ID3\x03\x00\x00\x00\x00\x00\x00' + os.urandom(20), 'binary', 'MP3 audio', 'audio/mpeg', 'mp3'); add('mp4', b'\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom', 'binary', 'MP4 / MOV media', 'video/mp4', 'mp4')
add('ogg', b'OggS\x00\x02' + os.urandom(20), 'binary', 'OGG media', 'audio/ogg', 'ogg'); add('woff', b'wOFF\x00\x01\x00\x00' + os.urandom(20), 'binary', 'WOFF font', 'font/woff', 'woff'); add('woff2', b'wOF2\x00\x01\x00\x00' + os.urandom(20), 'binary', 'WOFF2 font', 'font/woff2', 'woff2')
add('sqlite', b'SQLite format 3\x00' + os.urandom(20), 'binary', 'SQLite database', 'application/vnd.sqlite3', 'sqlite'); add('rtf', b'{\\rtf1\\ansi hello}', 'binary', 'RTF document', 'application/rtf', 'rtf'); add('postscript', b'%!PS-Adobe-3.0\n', 'binary', 'PostScript document', 'application/postscript', 'ps')
add('7z', b'7z\xbc\xaf\x27\x1c\x00\x04' + os.urandom(20), 'binary', '7-Zip archive', 'application/x-7z-compressed', '7z'); add('rar', b'Rar!\x1a\x07\x00' + os.urandom(20), 'binary', 'RAR archive', 'application/vnd.rar', 'rar')
add('elf', b'\x7fELF\x02\x01\x01' + os.urandom(20), 'binary', 'ELF executable', 'application/x-elf', 'elf'); add('exe', b'MZ\x90\x00\x03' + os.urandom(20), 'binary', 'Windows executable', 'application/vnd.microsoft.portable-executable', 'exe')
add('ole2', bytes.fromhex('d0cf11e0a1b11ae1') + os.urandom(30), 'binary', 'Legacy Office document (OLE2)', 'application/x-ole-storage', 'doc')
add('plain text', 'Hello, World!\nSecond line\n'.encode(), 'text', 'Plain text (UTF-8)', 'text/plain', 'txt'); add('unicode text', 'café € \U0001F600 नमस्ते\n'.encode(), 'text', 'Plain text (UTF-8)', 'text/plain', 'txt')
add('csv', b'id,name\n1,Asha\n2,Ravi\n', 'text', 'Plain text (UTF-8)', 'text/plain', 'txt'); add('bom text', b'\xef\xbb\xbfhello', 'text', 'Plain text (UTF-8)', 'text/plain', 'txt')
add('json object', json.dumps({'a': 1, 'b': [1, 2, 3], 'c': '€'}).encode(), 'text', 'JSON data', 'application/json', 'json'); add('json array', b'[1, 2, 3]', 'text', 'JSON data', 'application/json', 'json'); add('broken json is plain text', b'{"a": 1,', 'text', 'Plain text (UTF-8)', 'text/plain', 'txt')
add('xml', b'<?xml version="1.0"?>\n<root><a>1</a></root>', 'text', 'XML document', 'application/xml', 'xml'); add('svg', b'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>', 'text', 'SVG image (active content: do not open from unknown sources)', 'image/svg+xml', 'svg')
add('svg with xml header', b'<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"/>', 'text', 'SVG image (active content: do not open from unknown sources)', 'image/svg+xml', 'svg')
add('html', b'<!DOCTYPE html>\n<html><body>hi</body></html>', 'text', 'HTML document (active content: do not open from unknown sources)', 'text/html', 'html'); add('html lower', b'  <html><body>hi</body></html>', 'text', 'HTML document (active content: do not open from unknown sources)', 'text/html', 'html')
add('long euro text cut mid-character', ('€' * 30000).encode(), 'text', 'Plain text (UTF-8)', 'text/plain', 'txt')
add('empty', b'', 'empty', 'No data', 'application/octet-stream', '')
add('random binary with NUL', bytes([0, 1, 2, 3, 250, 251, 252, 253]) + os.urandom(40), 'binary', 'Unknown binary data', 'application/octet-stream', 'bin')
add('invalid utf-8 without NUL', b'\xff\xfeabc\x80', 'binary', 'Unknown binary data', 'application/octet-stream', 'bin')
add('two bytes', b'ab', 'text', 'Plain text (UTF-8)', 'text/plain', 'txt')
def pat(n): return bytes(((i * 31 + 7 + (i >> 8) * 13) & 255) for i in range(n))
P = []
for n in [0, 1, 2, 3, 4, 5, 48, 49152, 49153, 49155, 100000, 1000001, 5000003]:
    b = pat(n); s = base64.b64encode(b).decode(); u = base64.urlsafe_b64encode(b).decode().rstrip('=')
    P.append({'n': n, 'len': len(s), 'sha': hashlib.sha256(s.encode()).hexdigest(), 'ulen': len(u), 'usha': hashlib.sha256(u.encode()).hexdigest(), 'srcsha': hashlib.sha256(b).hexdigest()})
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'b64_file_vectors.json'), 'w', encoding='utf-8') as f: json.dump({'files': F, 'pat': P}, f, separators=(',', ':'))
print(len(F), 'files', len(P), 'patterns')
