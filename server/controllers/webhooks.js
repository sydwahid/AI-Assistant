import Stripe from "stripe";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";

const fulfillCheckoutMetadata = async (metadata) => {
    const { transactionId, appId } = metadata || {};
    if (appId !== 'quickgpt' || !transactionId) {
        return { ignored: true };
    }

    const transaction = await Transaction.findOneAndUpdate(
        { _id: transactionId, isPaid: false },
        { $set: { isPaid: true } },
        { new: true }
    );

    if (!transaction) {
        return { alreadyProcessed: true };
    }

    await User.updateOne({ _id: transaction.userId }, { $inc: { credits: transaction.credits } });
    return { fulfilled: true };
};

export const stripeWebhooks = async (request, response) => {
    if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
        return response.status(503).send("Stripe webhook not configured");
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const sig = request.headers["stripe-signature"];

    let event;

    try {
        event = stripe.webhooks.constructEvent(request.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (error) {
        return response.status(400).send(`Webhook Error: ${error.message}`);
    }

    try {
        switch (event.type) {
            case "checkout.session.completed": {
                const session = event.data.object;
                if (session.payment_status === "paid") {
                    await fulfillCheckoutMetadata(session.metadata);
                }
                break;
            }

            case "payment_intent.succeeded": {
                const paymentIntent = event.data.object;
                const sessionList = await stripe.checkout.sessions.list({
                    payment_intent: paymentIntent.id,
                    limit: 1,
                });

                const session = sessionList.data?.[0];
                if (!session) {
                    return response.json({ received: true, message: "Ignored event: No checkout session found" });
                }

                const result = await fulfillCheckoutMetadata(session.metadata);
                if (result.ignored) {
                    return response.json({ received: true, message: "Ignored event: Invalid app" });
                }
                break;
            }

            default:
                console.log("Unhandled event type:", event.type);
                break;
        }
        response.json({ received: true });
    } catch (error) {
        console.error("Webhook processing error:", error);
        response.status(500).send("Internal Server Error");
    }
}