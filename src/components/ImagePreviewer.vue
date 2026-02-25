<script setup>
import { ref, onMounted, nextTick, defineEmits } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  imgFile: Object,
  imgSrc: 'string',
  showBigImg: Boolean,
})
const img = ref(new Image())
onMounted(() => {
  nextTick(() => {
    if (imgRef.value && imgRef.value.complete) {
    }
  })

  //创建图片对象
  // const img = ref(new Image(props.imgSrc))
  // props.imgFile
  img.value.src = props.imgSrc
  console.log(props.imgSrc)
})

// console.log(props.imgSrc)
// img.src = '/src/assets/moon.jpg'

// const img = ref(new Image('/src/assets/moon.jpg'))
const isPointerDown = ref(false)
const imgRef = ref(null)
const toolsRef = ref(null)
const zoomInRef = ref(null)
const zoomOutRef = ref(null)
const saveRef = ref(null)
const cancelRef = ref(null)
const downLoadRef = ref(null)
const currentScale = ref(1)
const maxScale = ref(3)
const minScale = ref(0.3)
const imgWidth = ref(0)
const imgHeight = ref(0)
//左上角坐标
const X = ref(0)
const Y = ref(0)
//记录上一次鼠标位置
const lastPointerMove = ref({
  x: 0,
  y: 0,
})
//记录差值
const diff = ref({
  x: 0,
  y: 0,
})
//触发关闭
const emit = defineEmits(['handleImgPreClose'])
const handleImgClose = () => {
  emit('handleImgPreClose')
}
//滚动改变大小
const handleWheel = (e) => {
  // 阻止默认滚动行为
  // e.preventDefault()

  // 获取图片的实际显示尺寸（而非原始尺寸）
  const imgElement = imgRef.value
  const rect = imgElement.getBoundingClientRect()
  const displayWidth = rect.width
  const displayHeight = rect.height

  // 计算图片的原始尺寸
  const naturalWidth = imgElement.naturalWidth
  const naturalHeight = imgElement.naturalHeight

  // 缩放比例控制
  const scaleFactor = e.deltaY > 0 ? 1 / 1.1 : 1.1
  const newScale = currentScale.value * scaleFactor

  // 限制缩放范围
  if (newScale > maxScale.value) {
    currentScale.value = maxScale.value
  } else if (newScale < minScale.value) {
    currentScale.value = minScale.value
  } else {
    currentScale.value = newScale
  }

  // 以鼠标位置为中心进行缩放
  const containerRect = imgElement.parentElement.getBoundingClientRect()
  const mouseX = e.clientX - containerRect.left
  const mouseY = e.clientY - containerRect.top

  // 计算缩放前鼠标在图片上的相对位置
  const relativeX = (mouseX - X.value) / currentScale.value
  const relativeY = (mouseY - Y.value) / currentScale.value

  // 应用新的缩放比例后，重新计算图片位置
  X.value = mouseX - relativeX * currentScale.value
  Y.value = mouseY - relativeY * currentScale.value

  // 应用变换
  imgElement.style.transform = `translate3d(${X.value}px, ${Y.value}px, 0) scale(${currentScale.value})`
}
const handlePointerDown = (e) => {
  isPointerDown.value = true // 标记拖拽开始

  // 设置指针捕获，确保即使鼠标移出元素也能继续接收事件
  imgRef.value.setPointerCapture(e.pointerId)

  // 记录初始鼠标位置
  lastPointerMove.value = {
    x: e.clientX,
    y: e.clientY,
  }
}
const handlePointerMove = (e) => {
  if (isPointerDown.value) {
    // 只在拖拽状态下处理
    // 获取当前鼠标位置
    const currentLocal = {
      x: e.clientX,
      y: e.clientY,
    }

    // 计算与上次位置的差值（位移量）
    diff.value.x = currentLocal.x - lastPointerMove.value.x
    diff.value.y = currentLocal.y - lastPointerMove.value.y

    // 更新上次位置记录
    lastPointerMove.value = {
      x: currentLocal.x,
      y: currentLocal.y,
    }

    // 累加位移量到总偏移
    X.value += diff.value.x
    Y.value += diff.value.y

    // 应用变换：组合平移和缩放
    imgRef.value.style.transform = `translate3d(${X.value}px, ${Y.value}px, 0) scale(${currentScale.value})`
  }

  // 阻止默认行为，防止选择文本等干扰
  e.preventDefault()
}
//抬起鼠标
const handlePointerUp = () => {
  if (isPointerDown.value) {
    isPointerDown.value = false
  }
}
const updateTransform = () => {
  console.log(111)

  imgRef.value.style.transform = `translate(${X.value}px, ${Y.value}px) scale(${currentScale.value})`
}
//放大
const handleImgZoomIn = () => {
  // console.log(imgRef.value)
  // currentScale.value += itemSizeChange.value
  if (currentScale.value < maxScale.value) {
    currentScale.value = Math.min(currentScale.value + 0.1, maxScale.value)
    updateTransform()
  }
}
//缩小
const handleImgZoomOut = () => {
  // console.log(imgRef.value)
  // currentScale.value += itemSizeChange.value
  if (currentScale.value > minScale.value) {
    currentScale.value = Math.max(currentScale.value - 0.1, minScale.value)
    updateTransform()
  }
}
//下载(之后再说)
const handleImgSave = async () => {
  const imageUrl = props.imgSrc
  if (imageUrl === null) {
    ElMessage.error('下载失败')
    return
  }
  try {
    const response = await fetch(imageUrl)
    if (!response.ok) {
      ElMessage.error('下载失败，请稍后再试')
      return
    }
    const blob = await response.blob()
    const filename = 'image.png'
    downLoadRef.value.href = URL.createObjectURL(blob)
    downLoadRef.value.download = filename
    downLoadRef.value.click()
    ElMessage.success('下载成功')
  } catch (error) {
    ElMessage('下载失败，请重试', 'error')
  }
}
</script>

<template>
  <teleport to="body" v-if="showBigImg">
    <div class="img-pre">
      <div class="mask">
        <img
          id="bigImg"
          ref="imgRef"
          :src="props.imgSrc"
          alt=" "
          class="img"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerup="handlePointerUp"
          @wheel.passive="handleWheel"
          @dragstart.prevent
          @dragover.prevent
        />
      </div>
      <div class="tools" ref="toolsRef">
        <div ref="zoomInRef" class="zoom-in" @click="handleImgZoomIn"></div>
        <div ref="zoomOutRef" class="zoom-out" @click="handleImgZoomOut"></div>
        <div ref="saveRef" class="save" @click="handleImgSave"></div>
        <div ref="cancelRef" class="cancel" @click="handleImgClose"></div>
      </div>
      <a href="" class="down-load" ref="downLoadRef"></a>
    </div>
  </teleport>
</template>

<style scoped lang="scss">
.img-pre {
  z-index: 5;
  height: 100%;
  width: 100%;
  position: fixed;
  //left: 15%;
  top: 0;

  .mask {
    position: relative;
    background-color: rgba(163, 163, 163, 0.47);
    height: 100%;
    width: 100%;
    z-index: 5;

    .img {
      cursor: pointer;
      height: 100%;
      width: 100%;
      //margin: auto;
      //top: 0;
      position: relative;
      object-fit: contain;
      object-position: center;
      pointer-events: auto;
    }
  }

  .tools {
    background-color: #acc2ef;
    position: absolute;
    top: 0;
    width: 100%;
    height: 4vh;
    z-index: 6;
    display: flex;
    gap: 10px;
    padding: 0 10px;

    .zoom-in {
      height: 4vh;
      width: 4vh;
      background-image: url('/src/icon/zoomIn.png');
      background-repeat: no-repeat;
      background-size: 2.5vh;
      background-position: center;
      z-index: 7;
    }

    .zoom-out {
      height: 4vh;
      width: 4vh;
      background-image: url('/src/icon/zoomOut.png');
      background-repeat: no-repeat;
      background-size: 2.5vh;
      background-position: center;
      z-index: 7;
    }

    .save {
      height: 4vh;
      width: 4vh;
      background-image: url('/src/icon/save.png');
      background-repeat: no-repeat;
      background-size: 2.5vh;
      background-position: center;
      z-index: 7;
    }

    .cancel {
      height: 4vh;
      width: 4vh;
      background-image: url('/src/icon/cancel.png');
      background-repeat: no-repeat;
      background-size: 2.5vh;
      background-position: center;
      z-index: 7;
      margin-left: auto;
    }
  }
}
</style>
