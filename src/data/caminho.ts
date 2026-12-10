const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function caminho(path: `/${string}`) {
  return `${base}${path}`;
}
