import { initKObject, log } from './src'

const objectTest = initKObject()
objectTest.set({ test: ['a', 'b', 'c'] })
log(objectTest.object)