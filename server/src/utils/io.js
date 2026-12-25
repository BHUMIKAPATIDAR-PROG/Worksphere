let ioInstance = null;
module.exports = {
  setIO: (io) => { ioInstance = io; },
  getIO: () => ioInstance,
  emitToUser: (userId, event, payload) => { if (ioInstance) ioInstance.to(`user:${userId}`).emit(event, payload); },
  emitToCompany: (companyId, event, payload) => { if (ioInstance) ioInstance.to(`company:${companyId}`).emit(event, payload); },
};
