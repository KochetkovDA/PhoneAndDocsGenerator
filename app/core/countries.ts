export const countries = {
  RU: {
    name: 'Россия',
    documentLabel: 'Паспорт РФ',
    prefixes: '900 916 925 963 999',
    nationalLength: 10,
  },
  KZ: {
    name: 'Казахстан',
    documentLabel: 'ИИН',
    prefixes: '701 705 707 747 777',
    nationalLength: 10,
  },
  UZ: {
    name: 'Узбекистан',
    documentLabel: 'ПИНФЛ',
    prefixes: '90 91 93 94 97',
    nationalLength: 9,
  },
  KG: {
    name: 'Кыргызстан',
    documentLabel: 'ПИН',
    prefixes: '555 700 777 550',
    nationalLength: 9,
  },
  ZA: {
    name: 'ЮАР',
    documentLabel: 'ID Number',
    prefixes: '72 73 82 83',
    nationalLength: 9,
  },
  IN: {
    name: 'Индия',
    documentLabel: 'Aadhaar',
    prefixes: '98 99 97 88',
    nationalLength: 10,
  },
  PH: {
    name: 'Филиппины',
    documentLabel: 'PSN',
    prefixes: '917 918 927 998',
    nationalLength: 10,
  },
  MX: {
    name: 'Мексика',
    documentLabel: 'CURP',
    prefixes: '55 33 81',
    nationalLength: 10,
  },
} as const

export type Country = keyof typeof countries
export const codes = Object.keys(countries) as Country[]
