const { Scenes } = require("telegraf");
const QRCode = require("qrcode");

const myQrScene = new Scenes.WizardScene(
  "MY_QR_SCENE",
  (ctx) => {
    ctx.reply("Please enter tracking number:");
    return ctx.wizard.next();
  },
  async (ctx) => {
    const id = ctx.message.text;

    try {
      const buffer = await QRCode.toBuffer(id);
      await ctx.replyWithPhoto({ source: buffer });
      await ctx.reply("Here is your QR code!");
    } catch (err) {
      await ctx.reply("❌ Could not generate QR code. Try again.");
    }
  }
);

module.exports = myQrScene;
