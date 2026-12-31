/**
 * Supreme Public School - Password Generation Utilities
 * Generates secure, memorable, and clear random passwords for student & portal credentials.
 */

const SCHOOL_PREFIXES = ['Sps', 'Std', 'Edu', 'Sec', 'Pas', 'Sch'];
const SYMBOLS = ['@', '#', '$', '!'];
const DIGITS = '23456789'; // exclude 0 and 1 to prevent visual confusion

/**
 * Generates an official, highly readable random password.
 * Format: [School Prefix][Special Symbol][4-digit Random Number]
 * Example: Sps@7482, Std#9381, Edu$4829
 */
export const generateRandomPassword = (customPrefix?: string): string => {
  const prefix = customPrefix || SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)];
  const symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  
  // 4 random digits
  let randomNumbers = '';
  for (let i = 0; i < 4; i++) {
    randomNumbers += DIGITS.charAt(Math.floor(Math.random() * DIGITS.length));
  }

  return `${prefix}${symbol}${randomNumbers}`;
};

/**
 * Generates an alternative 8-character mixed random alphanumeric password
 * Example: K8#m9Q2a, 7H$3n9Pv
 */
export const generateRandomAlphanumericPassword = (length = 8): string => {
  const lettersUpper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lettersLower = 'abcdefghijkmnpqrstuvwxyz';
  const numbers = '23456789';
  const symbols = '@#$!';
  
  const all = lettersUpper + lettersLower + numbers + symbols;
  let pass = '';
  
  // Ensure diversity
  pass += lettersUpper.charAt(Math.floor(Math.random() * lettersUpper.length));
  pass += lettersLower.charAt(Math.floor(Math.random() * lettersLower.length));
  pass += symbols.charAt(Math.floor(Math.random() * symbols.length));
  pass += numbers.charAt(Math.floor(Math.random() * numbers.length));
  
  for (let i = 4; i < length; i++) {
    pass += all.charAt(Math.floor(Math.random() * all.length));
  }
  
  // Shuffle
  return pass.split('').sort(() => 0.5 - Math.random()).join('');
};
