/** Khẳng định thật: sai thì ném lỗi (console.assert chỉ in cảnh báo nên test vẫn "qua"). */
export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}
