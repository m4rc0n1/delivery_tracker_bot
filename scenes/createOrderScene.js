/*
Steps:

1.Enter item name
2.Enter pickup location
3.Enter destination
4.Enter phone number
5.Confirm details
6.Save order + generate tracking number
*/

const { Scenes, Markup } = require("telegraf");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const path = require("path");

const orderFilePath = path.join(__dirname, "..", "data", "orders.json");

const createOrderScene = new Scenes.WizardScene(
  "CREATE_ORDER_SCENE",
  (ctx) => {
    ctx.reply("What item do you want to send?");
    ctx.wizard.state.order = {};

    return ctx.wizard.next();
  },
  (ctx) => {
    ctx.wizard.state.order.item = ctx.message.text;
    ctx.reply("Enter pickup location:");
    return ctx.wizard.next();
  },
  (ctx) => {
    ctx.wizard.state.order.pickup = ctx.message.text;
    ctx.reply("Enter your destination");
    return ctx.wizard.next();
  },
  (ctx) => {
    ctx.wizard.state.order.destination = ctx.message.text;
    ctx.reply("Enter your phone number");
    return ctx.wizard.next();
  },
  (ctx) => {
    ctx.wizard.state.order.phone = ctx.message.text;
    const o = ctx.wizard.state.order;
    ctx.reply(
      `Please confirm your order:\n\nItem: ${o.item}\nPickup: ${o.pickup}\nDestination: ${o.destination}
      \nPhone: ${o.phone}`,
      Markup.inlineKeyboard([
        [Markup.button.callback("Confirm", "CONFIRM_ORDER")],
        [Markup.button.callback("Cancel", "CANCEL_ORDER")],
      ])
    );

    return ctx.wizard.next();
  },
  (ctx) => {
    if (!ctx.callbackQuery) return;
    const action = ctx.callbackQuery.data;
    ctx.answerCbQuery();

    if (action === "CONFIRM_ORDER") {
      saveOrder(ctx);
      ctx.reply("Your order has been created!");
    } else {
      ctx.reply("Order canceled.");
    }

    return ctx.scene.leave();
  }
);

function saveOrder(ctx) {
  const orders = JSON.parse(fs.readFileSync(orderFilePath, "utf-8"));

  const newOrder = {
    id: uuidv4(),
    customerId: ctx.from.id,
    ...ctx.wizard.state.order,
    status: "pending",
    courierId: null,
    createdAt: new Date().toISOString(),
  };

  orders.push(newOrder);

  fs.writeFileSync(orderFilePath, JSON.stringify(orders, null, 2));
  ctx.reply(`Your tracking number is \n\n${newOrder.id}`);
}

module.exports = createOrderScene;
