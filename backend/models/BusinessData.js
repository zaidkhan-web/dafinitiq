const mongoose = require('mongoose');

const businessDataSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    source: {
      type: String,
      enum: ['sales', 'finance', 'marketing'],
      required: true,
      index: true,
    },
    dataType: {
      type: String,
      enum: ['revenue', 'expenses', 'transactions', 'customers', 'campaigns', 'adSpend'],
      required: true,
    },
    period: {
      type: String,
      required: true,
    },
    value: {
      type: Number,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

businessDataSchema.index({ userId: 1, source: 1, period: 1 });

module.exports = mongoose.model('BusinessData', businessDataSchema);
