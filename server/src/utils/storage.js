const mongoose = require('mongoose');
const { Readable } = require('stream');

/**
 * File storage in MongoDB GridFS.
 * Why: hosts like Render/Railway/Fly have an EPHEMERAL disk - files saved to disk vanish on every redeploy.
 * GridFS keeps uploads in the same MongoDB (Atlas) as the rest of the data, so nothing extra to configure,
 * files survive redeploys, and downloads still go through our tenant-checked API (never public URLs).
 */
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });

function saveBuffer(buffer, filename, metadata = {}) {
  return new Promise((resolve, reject) => {
    const up = bucket().openUploadStream(filename, { metadata });
    Readable.from(buffer).pipe(up).on('error', reject).on('finish', () => resolve(String(up.id)));
  });
}
const openStream = (fileId) => bucket().openDownloadStream(new mongoose.mongo.ObjectId(fileId));
async function removeFile(fileId) {
  try { if (fileId) await bucket().delete(new mongoose.mongo.ObjectId(fileId)); } catch (e) { /* already gone */ }
}
module.exports = { saveBuffer, openStream, removeFile };
