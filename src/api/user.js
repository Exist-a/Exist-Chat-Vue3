import request from '@/utils/request'

export const userRegister = ({ username, password, passwordAgain }) => {
  return request.post('/api/user/register', { username, password, passwordAgain })
}
export const userLogin = ({ username, password }) => {
  return request.post('/api/user/login', { username, password })
}
export const userInfo = (username) => {
  return request.post('/api/user/info', { username })
}
export const userFriend = (EID) => {
  return request.get('/api/user/friends', { params: EID })
}
export const userNewFriends = (EID) => {
  return request.get('/api/user/newFriends', { params: EID })
}
export const userSelect = (text, EID) => {
  return request.get('/api/user/selectUser', { params: { text: text, EID: EID } })
}
export const userUpdateNewMsg = (userEID, friendEID, msg) => {
  return request.get('/api/user/updateNewMsg', {
    params: { newMsg: msg, friendEID: friendEID, userEID: userEID },
  })
}
export const userInputNewFriend = (sender_id, receiver_id, content) => {
  return request.post('/api/user/inputFriendReq', { sender_id, receiver_id, content })
}

export const userUpdateFriendReq = (code, id) => {
  return request.get('/api/user/updateFriendReq', { params: { code, id } })
}
export const userAddFriend = (
  user_id,
  friend_id,
  friend_nickname,
  friend_bir,
  friend_pic,
  user_nickname,
  user_bir,
  user_pic,
) => {
  return request.post('/api/user/addFriend', {
    user_id,
    friend_id,
    friend_nickname,
    friend_bir,
    friend_pic,
    user_nickname,
    user_bir,
    user_pic,
  })
}
export const userUpdateInfo = ({ username, EID, bir }) => {
  return request.post('/api/user/updateInfo', {
    username,
    EID,
    bir,
  })
}
