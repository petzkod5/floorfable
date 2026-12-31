export function replaceUnlessChanged<Value>(now: Value, before: Value, after: Value): Value {
  return now === before ? after : now;
}
