
const mongoose = require("mongoose");

const tenantSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },

        profession: {
            type: String,
            required: true,
            enum: ["Student", "Working Professional", "Other"]
        },

        referralCode: {
            type: String,
            default: ""
        },

        roomId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: true
        },

        roomNumber: {
            type: String,
            required: true
        },

        sharingType: {
            type: Number,
            required: true,
            enum: [2, 4, 6]
        },

        monthlyRent: {
            type: Number,
            required: true,
            min: 1
        },

        discountAmount: {
            type: Number,
            default: 0
        },

        finalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        paidAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "partial", "paid", "failed"],
            default: "pending"
        },

        tenantStatus: {
            type: String,
            enum: ["pending", "active", "inactive"],
            default: "pending"
        },

        registrationSource: {
            type: String,
            enum: ["QR", "Owner"],
            default: "QR"
        },

        joiningDate: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Tenant", tenantSchema);
