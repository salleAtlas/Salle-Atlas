const Stripe = require('stripe');
const env = require('./env.config');

const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;

module.exports = stripe;
