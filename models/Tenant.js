
const mongoose = require("mongoose");

const tenantSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        required: true
    },
    roomNumber: {
        type: String,
        required: true
    },
    monthlyRent: {
        type: Number,
        required: true,
        min: 0
    },
    joiningDate: {
        type: Date,
        required: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Tenant", tenantSchema);
