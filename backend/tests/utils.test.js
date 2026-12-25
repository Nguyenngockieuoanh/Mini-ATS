const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const escapeRegex = require('../src/utils/escapeRegex');
const { isValidEmail, isDeadlinePassed, isValidHttpUrl } = require('../src/utils/validation');
const { escapeCsvCell, buildCsv } = require('../src/utils/csv');

describe('escapeRegex', () => {
  it('escapes regex metacharacters safely', () => {
    const raw = 'React.js (v18)+ [dev]*?^${}|\\';
    const escaped = escapeRegex(raw);
    const regex = new RegExp(escaped);
    assert.equal(regex.test(raw), true);
    assert.equal(regex.test('ReactXjs v18 dev'), false);
  });
});

describe('validation helpers', () => {
  it('validates emails accurately', () => {
    assert.equal(isValidEmail('hr@company.com'), true);
    assert.equal(isValidEmail(' USER@EXAMPLE.COM '), true);
    assert.equal(isValidEmail('not-an-email'), false);
    assert.equal(isValidEmail('missing@domain'), false);
    assert.equal(isValidEmail(''), false);
  });

  it('checks deadlines against end of day', () => {
    const yesterday = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    assert.equal(isDeadlinePassed(yesterday), true);
    assert.equal(isDeadlinePassed(tomorrow), false);
    assert.equal(isDeadlinePassed(null), false);
  });

  it('validates http/https URLs only', () => {
    assert.equal(isValidHttpUrl('https://meet.google.com/abc'), true);
    assert.equal(isValidHttpUrl('http://localhost:5173'), true);
    assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpUrl('Phòng họp tầng 3'), false);
  });
});

describe('csv helpers', () => {
  it('quotes cells and escapes double quotes', () => {
    assert.equal(escapeCsvCell('Xin chào "HR"'), '"Xin chào ""HR"""');
    assert.equal(escapeCsvCell(null), '""');
  });

  it('neutralizes spreadsheet formula injection', () => {
    assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
    assert.equal(escapeCsvCell('+123456'), `"'+123456"`);
    assert.equal(escapeCsvCell('-cmd'), `"'-cmd"`);
    assert.equal(escapeCsvCell('@evil'), `"'@evil"`);
  });

  it('prepends UTF-8 BOM for Vietnamese Excel compatibility', () => {
    const csv = buildCsv(['Mã', 'Tên'], [['APP-2026-0001', 'Trần Văn Bình']]);
    assert.equal(csv.startsWith('\uFEFF'), true);
    assert.equal(csv.includes('"Trần Văn Bình"'), true);
  });
});
