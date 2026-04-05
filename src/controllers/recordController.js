const FinancialRecord = require('../models/FinancialRecord');

// GET /api/records
const getRecords = async (req, res, next) => {
  try {
    const { type, category, startDate, endDate, search, page = 1, limit = 10, sort = '-date' } = req.query;

    const filter = {};

    if (type) filter.type = type;
    if (category) filter.category = category;

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    if (search) {
      filter.notes = { $regex: search, $options: 'i' };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [records, total] = await Promise.all([
      FinancialRecord.find(filter)
        .populate('createdBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      FinancialRecord.countDocuments(filter),
    ]);

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      records,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/records/:id
const getRecordById = async (req, res, next) => {
  try {
    const record = await FinancialRecord.findById(req.params.id).populate('createdBy', 'name email');
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
    res.json({ success: true, record });
  } catch (error) {
    next(error);
  }
};

// POST /api/records  — admin only
const createRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    const record = await FinancialRecord.create({
      amount,
      type,
      category,
      date: date || new Date(),
      notes,
      createdBy: req.user._id,
    });

    await record.populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Financial record created',
      record,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/records/:id  — admin only
const updateRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    const record = await FinancialRecord.findByIdAndUpdate(
      req.params.id,
      { amount, type, category, date, notes },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    res.json({ success: true, message: 'Record updated', record });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/records/:id  — admin only (soft delete)
const deleteRecord = async (req, res, next) => {
  try {
    const record = await FinancialRecord.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true },
      { new: true }
    );

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    res.json({ success: true, message: 'Record deleted (soft delete)' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getRecords, getRecordById, createRecord, updateRecord, deleteRecord };
