// Sổ đăng ký kênh: thêm kênh mới (Messenger, Slack…) = thêm một file trong lib/channels/ rồi khai ở đây.
import * as zalo from './channels/zalo.mjs';
import * as telegram from './channels/telegram.mjs';

export const CHANNELS = { zalo, telegram };
export const verify = (platform, token) => CHANNELS[platform].verify(token);
export const createChannel = (bot, hooks) => CHANNELS[bot.platform].createChannel(bot, hooks);
