// Small formatting helpers. No server code here, so client components can import them.

export const formatDateToLocal = (dateStr: string, locale: string = 'en-US') => {
  const date = new Date(dateStr);
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  };
  const formatter = new Intl.DateTimeFormat(locale, options);
  return formatter.format(date);
};

// "Ada Lovelace"
export const fullName = (firstName: string, lastName: string) =>
  `${firstName} ${lastName}`.trim();

// "Lovelace, Ada", as sessions store tutor and tutee names
export const lastFirst = (firstName: string, lastName: string) =>
  lastName && firstName ? `${lastName}, ${firstName}` : `${lastName}${firstName}`;
