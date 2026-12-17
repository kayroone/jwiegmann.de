export type Theme =
  | "stars"
  | "spring"
  | "vines"
  | "halloween"
  | "christmas"
  | "winter";

export type BackgroundKind = "stars" | "grass" | "crystals";

const OCTOBER = 9;
const DECEMBER = 11;
const CHRISTMAS_START_DAY = 23;
const SPRING_MONTHS = [2, 3, 4];
const WINTER_MONTHS = [11, 0, 1];

export function getThemeForDate(date: Date): Theme {
  const month = date.getMonth();

  if (month === OCTOBER) {
    return "halloween";
  }
  if (SPRING_MONTHS.includes(month)) {
    return "spring";
  }
  if (month === DECEMBER && date.getDate() >= CHRISTMAS_START_DAY) {
    return "christmas";
  }
  if (WINTER_MONTHS.includes(month)) {
    return "winter";
  }
  return "stars";
}

export function getBackgroundForTheme(theme: Theme): BackgroundKind | null {
  switch (theme) {
    case "stars":
      return "stars";
    case "spring":
      return "grass";
    case "christmas":
    case "winter":
      return "crystals";
    case "vines":
    case "halloween":
      return null;
  }
}
