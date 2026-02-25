import request from '@/utils/request.js'

export const getMsg = (sender_id, receiver_id, pageSize, page) => {
  return request.post('/api/chat/getMsg', {
    sender_id: sender_id,
    receiver_id: receiver_id,
    pageSize,
    page,
  })
}
export const inputText = ({ sender_id, receiver_id, word, isUndo, isDel }) => {
  return request.post('/api/chat/inputText', {
    sender_id: sender_id,
    receiver_id: receiver_id,
    word: word,
    isUndo: isUndo,
    isDel: isDel,
  })
}
export const insertOfflineMsg = (sender_id, receiver_id, msg_id, create_time) => {
  return request.post('/api/chat/offlineMsg', {
    sender_id,
    receiver_id,
    msg_id,
    create_time,
  })
}
export const unreadMsg = (receiver_id) => {
  return request.get('/api/chat/unreadMsgNum', { params: { receiver_id } })
}

export const updateUnreadMsg = (receiver_id) => {
  return request.get('/api/chat/updateUnreadMsg', { params: { receiver_id } })
}

export const getFile = (file_id, type) => {
  return request.get('/api/chat/getFile', { params: { file_id, type } })
}
