import { defineParams } from "@sveltejs/kit/params";

export const params = defineParams({
  integer: (value) => {
    if (!/^[1-9]\d*$/.test(value)) return;
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) return;
    return id;
  },
});
