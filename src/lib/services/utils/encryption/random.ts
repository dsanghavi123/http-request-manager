export const Random = () => {
  const typedArray = new Uint8Array(1)
  const randomValue = crypto.getRandomValues(typedArray)[0]
  const randomFloat = randomValue / Math.pow(2, 8)
  return randomFloat
}

export const RandomNumber = (min: number, max: number) => {
  return Math.floor(Random() * max) + min
}

export const RandomNumbers = (min: number, max: number, length: number) => {
  const numbers: number[] = []
  for (let i = 0; i < length; i++) numbers.push(Math.floor(Random() * max) + min)
  return numbers
}

export const RandomNumbersUnique = (min: number, max: number, length: number) => {
  let count = 0;

  // Adjust the length if it exceeds the number of unique numbers possible in the range
  if (length > (max - min + 1)) {
    console.error('error encountered');
    length = max - min + 1;
  }

  console.log('length', length);
  const numbers: number[] = [];
  const maxAttempts = length * 100 ; // Safeguard to prevent infinite loops

  while (numbers.length < length && count < maxAttempts) {

    const num = Math.floor(Random() * max) + min;

    if (!numbers.includes(num)) {
      numbers.push(num);
    }
  }

  if (count >= maxAttempts) {
    throw new Error('Maximum attempts exceeded while generating unique numbers');
  }

  return numbers;
};

export const RandomStr = () => {

  const typedArray = new Uint8Array(8)
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return array[0].toString(36)

}

export const RandomSignature = () => {

  const typedArray = new Uint8Array(8)
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return array[0]

}

export const UUID = () => {
  return self.crypto.randomUUID()
}

/**
 * Generate a UUID string (legacy format)
 */
export const UUID_STR = (): string => {
  const s4 = () => {
    return Math.floor((1 + Random()) * 0x10000)
      .toString(16)
      .substring(1);
  };
  return s4() + s4() + '-' + s4() + '-' + s4() + '-' + s4() + '-' + s4() + s4() + s4();
};


