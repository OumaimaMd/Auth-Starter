import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    titre: { type: String, required: true },
    auteur: { type: String, required: true },
    categorie: { type: String, default: 'Cybersecurite' },
    contenu: { type: String, required: true }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export default mongoose.model('Article', articleSchema);