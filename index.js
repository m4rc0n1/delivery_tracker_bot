const { Telegraf, Scenes, session, Markup } = require("telegraf");
const createOrderScene = require("./scenes/createOrderScene");
const myQrScene = require("./scenes/myQrScene");
const fs = require("fs");

const bot = new Telegraf("8276883023:AAE0_klpzLsqG0SUwgwDsI9ZlRNlj0UYNyQ");
const stage = new Scenes.Stage([createOrderScene, myQrScene]);

function notifyCustomer(customerId, message) {
  bot.telegram.sendMessage(customerId, message).catch((err) => {
    console.error("Failed to notify customer\n", err);
  });
}

bot.use(session({ defaultSession: () => ({}) }));
bot.use(stage.middleware());
bot.start((ctx) => ctx.reply("Welcome to Delivery Tracker Bot"));

bot.command("createorder", (ctx) => {
  ctx.scene.enter("CREATE_ORDER_SCENE");
});

bot.command("myqr", (ctx) => ctx.scene.enter("MY_QR_SCENE"));

bot.command("courier", (ctx) => {
  const couriers = JSON.parse(fs.readFileSync("data/couriers.json"));

  if (!couriers.some((c) => c.id === ctx.from.id)) {
    return ctx.reply("You are not a registered courier.");
  }

  ctx.reply(
    "Courier Panel: ",
    Markup.inlineKeyboard([
      [Markup.button.callback("View Orders", "COURIER_VIEW")],
    ])
  );
});

bot.command("track", (ctx) => {
  const input = ctx.message.text.split(" ");

  if (input.length < 2) {
    return ctx.reply(
      "Please provide a tracking number.\nExample:\n /track 1234e567"
    );
  }

  const trackingId = input[1];
  const orders = JSON.parse(fs.readFileSync("data/orders.json"));
  const order = orders.find((o) => o.id === trackingId);

  if (!order) {
    return ctx.reply("❌ Order not found. Please check your tracking number.");
  }

  ctx.reply(
    `Order Details\n
    Item: ${order.item}
    From: ${order.pickup}
    To: ${order.destination}
    Phone: ${order.phone}
    
    Status: ${order.status.replace(/_/g, " ")}
    Couirer: ${order.courierId ? order.courierId : "Not assignet yet"}
    Created: ${order.createdAt}`,
    { parse_mode: "Markdown" }
  );
});

bot.action("COURIER_VIEW", (ctx) => {
  const orders = JSON.parse(fs.readFileSync("data/orders.json"));

  const pending = orders.filter((o) => o.courierId === null);

  if (pending.length === 0) {
    return ctx.reply("No pending orders.");
  }

  const buttons = pending.map((o) => [
    Markup.button.callback(
      `${o.item} (${o.pickup} -> ${o.destination})`,
      `TAKE_${o.id}`
    ),
  ]);

  ctx.reply("Pending orders:", Markup.inlineKeyboard(buttons));
});

bot.action(/TAKE_(.*)/, (ctx) => {
  const id = ctx.match[1];

  const orders = JSON.parse(fs.readFileSync("data/orders.json"));
  const order = orders.find((o) => o.id === id);

  order.courierId = ctx.from.id;
  order.status = "accepted";

  fs.writeFileSync("data/orders.json", JSON.stringify(orders, null, 2));

  ctx.reply("Order accepted!");
  notifyCustomer(
    order.customerId,
    `Your order has been accepted by a courier.`
  );

  ctx.reply(
    "Update order status:",
    Markup.inlineKeyboard([
      [Markup.button.callback("Picked Up 📦", `STATUS_${order.id}_picked`)],
      [Markup.button.callback("On The Way 🚚", `STATUS_${order.id}_way`)],
      [Markup.button.callback("Delivered ✅", `STATUS_${order.id}_delivered`)],
    ])
  );
});

bot.action(/STATUS_(.+)_(.+)/, (ctx) => {
  const orderId = ctx.match[1];
  const newStatus = ctx.match[2];

  const orders = JSON.parse(fs.readFileSync("data/orders.json"));
  console.log(orderId);
  const order = orders.find((o) => o.id === orderId);

  if (!order) return ctx.reply("Order not found.");

  order.status = newStatus;

  fs.writeFileSync("data/orders.json", JSON.stringify(orders, null, 2));

  const niceStatus = newStatus.replace(/_/g, " ");

  ctx.reply(`Status updated to: ${niceStatus}`);

  notifyCustomer(
    order.customerId,
    `Your order status has been updated: ${niceStatus}`
  );

  ctx.answerCbQuery("Status updated");
});

// STATUS FLOW
// pending → accepted → picked_up → on_the_way → delivered

bot.launch();
