const Stripe = require('stripe');
const User = require('../models/User');

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const PREMIUM_PRICE_CENTS = 999; // $9.99

exports.createCheckoutSession = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const user = await User.findById(userId).select('email name');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!process.env.STRIPE_SECRET_KEY?.trim()) {
      return res.status(500).json({ success: false, message: 'Stripe is not configured' });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Premium Subscription',
              description: 'Unlimited AI prompts, advanced insights, and full access to all features.',
              images: [],
            },
            unit_amount: PREMIUM_PRICE_CENTS,
          },
          quantity: 1,
        },
      ],
      customer_email: user.email,
      metadata: {
        userId: userId.toString(),
      },
      success_url: `${FRONTEND_URL}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND_URL}/subscription/cancel`,
    });

    res.json({ success: true, url: session.url, sessionId: session.id });
  } catch (error) {
    next(error);
  }
};

exports.verifySession = async (req, res, next) => {
  try {
    const { session_id } = req.query;
    const userId = req.user?.id;

    if (!session_id) {
      return res.status(400).json({ success: false, message: 'session_id is required' });
    }
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const session = await stripe.checkout.sessions.retrieve(session_id, {
      expand: ['payment_intent'],
    });

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }
    if (session.metadata?.userId !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Session does not belong to this user' });
    }
    if (session.payment_status !== 'paid') {
      return res.status(400).json({ success: false, message: 'Payment not completed' });
    }

    await User.findByIdAndUpdate(userId, {
      subscriptionTier: 'premium',
      $unset: { tier: 1 },
    });

    res.json({ success: true, message: 'Upgraded to Premium', subscriptionTier: 'premium' });
  } catch (error) {
    next(error);
  }
};
