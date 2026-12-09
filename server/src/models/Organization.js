// Organization = one account on the platform (SPEC §1 Organization).
// We keep models in one folder because many features use them
// (auth, requireAuth, events and the admin panel later).

import mongoose from "mongoose";
import { PHONE_REGEX } from "@app/shared";

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    // unique creates a unique index: the DB itself stops two accounts with one email,
    // even if two signups arrive at the same moment.
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Zod has already removed spaces and dashes before we save.
    phone: {
      type: String,
      required: true,
      match: PHONE_REGEX,
    },
    // select: false means normal queries never return the hash.
    // Login asks for it on purpose with .select("+passwordHash").
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    logoUrl: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
      maxlength: 1000,
    },
    // false = blocked by the platform admin (D26). Login and requireAuth return 403.
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// We send only these fields to the client. passwordHash and isActive stay on the server.
organizationSchema.methods.toPublicJSON = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone,
    logoUrl: this.logoUrl,
    description: this.description,
  };
};

const Organization = mongoose.model("Organization", organizationSchema);

export default Organization;
