import {formatBytes, formatDate, formatDuration, formatPercentage, truncateString} from '../../utils/formatters';

describe('formatBytes', () => {
  it('should format 0 bytes correctly', () => {
    expect(formatBytes(0)).toBe('0 Bytes');
  });

  it('should format bytes correctly', () => {
    expect(formatBytes(500)).toBe('500 Bytes');
  });

  it('should format kilobytes correctly', () => {
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
  });

  it('should format megabytes correctly', () => {
    expect(formatBytes(1048576)).toBe('1 MB');
    expect(formatBytes(5242880)).toBe('5 MB');
  });

  it('should format gigabytes correctly', () => {
    expect(formatBytes(1073741824)).toBe('1 GB');
  });

  it('should respect decimal places', () => {
    expect(formatBytes(1536, 0)).toBe('2 KB');
    expect(formatBytes(1536, 3)).toBe('1.500 KB');
  });
});

describe('formatDuration', () => {
  it('should format seconds correctly', () => {
    expect(formatDuration(5000)).toBe('5s');
    expect(formatDuration(45000)).toBe('45s');
  });

  it('should format minutes correctly', () => {
    expect(formatDuration(60000)).toBe('1m 0s');
    expect(formatDuration(150000)).toBe('2m 30s');
  });

  it('should format hours correctly', () => {
    expect(formatDuration(3600000)).toBe('1h 0m');
    expect(formatDuration(5400000)).toBe('1h 30m');
  });

  it('should format days correctly', () => {
    expect(formatDuration(86400000)).toBe('1d 0h');
    expect(formatDuration(172800000)).toBe('2d 0h');
  });
});

describe('formatPercentage', () => {
  it('should calculate percentage correctly', () => {
    expect(formatPercentage(25, 100)).toBe('25%');
    expect(formatPercentage(50, 200)).toBe('25%');
  });

  it('should handle zero total', () => {
    expect(formatPercentage(10, 0)).toBe('0%');
  });

  it('should round percentage', () => {
    expect(formatPercentage(1, 3)).toBe('33%');
    expect(formatPercentage(2, 3)).toBe('67%');
  });
});

describe('truncateString', () => {
  it('should not truncate short strings', () => {
    expect(truncateString('Hello', 10)).toBe('Hello');
  });

  it('should truncate long strings', () => {
    expect(truncateString('Hello World', 8)).toBe('Hello...');
  });

  it('should handle exact length', () => {
    expect(truncateString('Hello', 5)).toBe('Hello');
  });
});
