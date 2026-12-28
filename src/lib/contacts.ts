// Единственное место с реальными контактами магазина — используется
// в шапке, подвале и на странице контактов, чтобы значения не расходились.
const telegramChat = "@ijoyshop";
const telegramChannel = "@ijoyru";
const vkCommunity = "vk.ru/iphonejoy";

export const CONTACTS = {
  phone: "+7 (985) 217-91-35",
  phoneHref: "tel:+79852179135",
  telegramChat,
  telegramChannel,
  vkCommunityUrl: `https://${vkCommunity}`,
  telegramChatUrl: `https://t.me/${telegramChat.slice(1)}`,
  telegramChannelUrl: `https://t.me/${telegramChannel.slice(1)}`,
} as const;

export const STORE_HOURS = "11:00–20:00";
export const STORE_ADDRESS = "г. Москва, Багратионовский проезд, 7к2";
export const MOSCOW_DELIVERY = "Заказы до 19:00 доставляем по Москве в тот же день.";

export const MESSENGERS = [
  { label: "Чат для заказов в Telegram", value: CONTACTS.telegramChat, href: CONTACTS.telegramChatUrl },
  { label: "Канал Айджой в Telegram", value: CONTACTS.telegramChannel, href: CONTACTS.telegramChannelUrl },
  { label: "Сообщество ВКонтакте", value: vkCommunity, href: CONTACTS.vkCommunityUrl },
] as const;

// Год основания магазина — для копирайта в подвале (© 2023–текущий год).
export const FOUNDED_YEAR = 2023;
