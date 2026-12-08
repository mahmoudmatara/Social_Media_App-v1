import { Schema } from "mongoose";

export const softDeletePlugin = (schema: Schema<any>) => {
  schema.add({ deletedAt: { type: Date, default: null } });
  schema.index({ deletedAt: 1 });

  schema.pre(["find", "findOne", "countDocuments", "findOneAndUpdate", "updateOne", "updateMany"], function () {
    const { paranoid, ...filter } = this.getFilter() as Record<string, unknown>;
    if (paranoid === false) {
      this.setQuery(filter);
      return;
    }
    if (!("deletedAt" in filter)) filter.deletedAt = null;
    this.setQuery(filter);
  });
};
