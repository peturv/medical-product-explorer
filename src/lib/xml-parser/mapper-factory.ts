interface Mapper {
  map(parsed: any): any;
}

export function getMapperForParsedXml(parsed: any): any {
  const keys = Object.keys(parsed).filter((key) => !key.startsWith('!xml'));
  // TODO: Note that this will not support arrays.
  return keys.reduce((acc, key) => {
    acc[key] = parsed[key];
    return acc;
  }, {} as Record<string, any>);
}