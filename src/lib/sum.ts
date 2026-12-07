export function sum(getCount: () => number, initial: number = 0) {
  return {
    get value() {
      return getCount() + initial;
    },
  };
}
