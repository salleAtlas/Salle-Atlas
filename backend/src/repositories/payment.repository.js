const Payment = require('../models/payment.model');
const { PaymentStatus } = require('../models/enums');

async function getPaidRevenueBetween(fromDate, toDate) {
  const match = {
    status: PaymentStatus.SUCCEEDED,
  };

  if (fromDate || toDate) {
    match.payment_date = {};
    if (fromDate) {
      match.payment_date.$gte = new Date(fromDate);
    }
    if (toDate) {
      match.payment_date.$lte = new Date(toDate);
    }
  }

  const rows = await Payment.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$payment_date' },
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return rows;
}

module.exports = {
  getPaidRevenueBetween,
};
