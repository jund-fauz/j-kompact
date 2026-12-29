import { beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { value1, value2, value3 } from './Value'
import { initObject, isEmpty, isObject, KObject, parse, toJSObject, initArray, KArray, initString, kArray, kObject, log, setLanguage } from '../src'

describe('KObject', () => {
  describe('static', () => {
    describe('fromEntries', () => {
      it('should return an KObject based on array entries parameter', () => {
        expect(KObject.fromEntries([['value1', value1], ['value2', value2]])).toEqual(initObject({ value1, value2 }))
      })
    })

    describe('assign', () => {
      it('should return an KObject based on array of object parameter', () => {
        expect(KObject.assign(initArray<Record<string, string>>([{ value1 }, { value2 }]))).toEqual(initObject({ value1, value2 }))
      })
    })
  })

  describe('instance', () => {
    let mockMlObject: KObject<string>
    beforeEach(() => {
      mockMlObject = initObject({ value2, value1 })
    })

    describe('toJSON', () => {
      it('should give a copy of the plain object, used by JSON.stringify', () => {
        const user = initObject({ name: 'Jundi', keys: 1 })
        const json = user.toJSON()
        json.name = 'Other'
        expect(json).toEqual({ name: 'Other', keys: 1 })
        expect(user.object.name).toBe('Jundi')
        expect(JSON.stringify(user)).toBe('{"name":"Jundi","keys":1}')
        expect(JSON.stringify({ list: [user] })).toBe('{"list":[{"name":"Jundi","keys":1}]}')
      })
    })

    describe('reverse', () => {
      it('should reverse keys and values', () => {
        expect(mockMlObject.reverse()).toEqual(initObject({ [value2]: 'value2', [value1]: 'value1' }))
      })
    })

    describe('map', () => {
      it('should make a new KObject based on the given function', () => {
        expect(mockMlObject.map((_, value) => [value, value])).toEqual(initObject({
          [value2]: value2,
          [value1]: value1
        }))

        expect(mockMlObject.map((key, value) => [key, initArray(value)])).toEqual(initObject({
          value2: initArray(value2),
          value1: initArray(value1)
        }))

        expect(mockMlObject.map((key, value) => [key, initObject({ value }).object])).toEqual(initObject({
          value2: { value: value2 },
          value1: { value: value1 }
        }))
      })
    })

    describe('forEach', () => {
      it('should run looping for each key-value pair on the object', () => {
        const mockLog = vi.fn()
        mockMlObject.forEach((key, value) => mockLog('Key:', key, '\nValue:', value))
        expect(mockLog).toHaveBeenCalledTimes(2)
        expect(mockLog).toHaveBeenLastCalledWith('Key:', 'value1', '\nValue:', value1)
      })
    })

    describe('mapToArray', () => {
      it('should return KArray of values based on the given function', () => {
        expect(mockMlObject.mapToArray((_, value) => value)).toEqual(initArray([value2, value1]))
      })
    })

    describe('filter', () => {
      it('should filtering the object based on given condition', () => {
        expect(mockMlObject.filter((_, value) => value === value2)).toEqual(initObject({ value2 }))
      })
    })

    describe('get', () => {
      it('should return a value if given only one key', () => {
        expect(mockMlObject.get('value2')).toBe(value2)
      })

      it('should return an KArray of values if given many keys', () => {
        expect(mockMlObject.get('value1', 'value2')).toEqual(initArray([value1, value2]))
        expect(mockMlObject.get('value2', 'value3', 'value1')).toEqual(initArray([value2, undefined, value1]))
      })

      it('should return an KArray of values without null or undefined if configured', () => {
        expect(mockMlObject.get('value2', 'value3', 'value1', { isDeleteNull: true })).toEqual(initArray([value2, value1]))
      })
    })

    describe('keyOf', () => {
      it.for([
        [value2, initString('value2')],
        [[value1, value2], initArray(['value1', 'value2']).map(value => initString(value))]
      ])('should return key(s) based on the given value(s)', ([param, expected]) => {
        expect(mockMlObject.keyOf(param as string | string[])).toEqual(expected)
      })
    })

    describe('delete', () => {
      it.for([
        ['value1', initObject({ value2 })],
        [['value2', 'value1'], initObject()]
      ])('should delete specific key-value pair based on the given key(s)', ([param, expected]) => {
        expect(mockMlObject.delete(param as string).object).toEqual((expected as KObject<string>).object)
      })
    })

    describe('set', () => {
      it.for([
        [['value1', value2], { value1: value2, value2 }],
        [[['value2', 'value1'], [value1, value2]], { value1: value2, value2: value1 }],
        [[{ value1: value2, value3 }], { value2, value1: value2, value3 }]
      ])('should change the object based on parameter input', ([param, expected]) => {
        expect(mockMlObject.set(...(param as Parameters<KObject<string>['set']>)).object).toEqual(expected)
      })
    })

    describe('convertValueAs', () => {
      it.for([
        [initObject({ value1, value2 }), kArray, { value1: initArray(value1), value2: initArray(value2) }],
        [initObject({ value1: { value1 }, value2: { value2 } }), kObject, initObject({
          value1: initObject({ value1 }),
          value2: initObject({ value2 })
        })]
      ])('should convert based on the given type', ([object, type, expected]) => {
        expect((object as KObject<unknown>).convertValueAs(type as typeof kObject || typeof kArray)).toEqual(initObject(expected as unknown as Record<string, string>))
      })

      it('should log and return the same KObject if the given type is invalid', () => {
        const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
        expect(mockMlObject.convertValueAs('Unknown' as typeof kArray)).toBe(mockMlObject)
        expect(logSpy).toHaveBeenCalledWith('Tipe tidak valid: Unknown')
        logSpy.mockRestore()
      })
    })
  })
})

describe('initObject', () => {
  it('should initialize an KObject correctly based on input', () => {
    const emptyMlObject = initObject()
    expect(emptyMlObject).toBeInstanceOf(KObject)
    expect(emptyMlObject.object).toEqual({})
    expect(emptyMlObject.entries()).toEqual(initArray())

    const kObject = initObject({ value2, value1 })
    expect(kObject).toBeInstanceOf(KObject)
    expect(kObject.object).toEqual({ value2, value1 })
    expect(kObject.entries()).toEqual(initArray([['value2', value2], ['value1', value1]]))
    expect(kObject.keys()).toEqual(initArray(['value2', 'value1']))
    expect(kObject.values()).toEqual(initArray([value2, value1]))
  })
})

describe('isObject', () => {
  it.for([
    { value2 },
    initObject({ value2 })
  ])('should return true if the given parameter is a plain object or an instance of KObject', (param) => {
    expect(isObject(param)).toBe(true)
  })

  it.for([
    [value2],
    new Date()
  ])('should return false if the given is not one of: a plain object nor an instance of KObject', (param) => {
    expect(isObject(param)).toBe(false)
  })
})

describe('isEmpty', () => {
  it('should return true if an object is empty', () => {
    expect(isEmpty({})).toBe(true)
  })

  it('should return false if an object is not empty', () => {
    expect(isEmpty({ value2 })).toBe(false)
  })
})

describe('parse', () => {
  it.for([
    `{ "value2": "${value2}", "value1": "${value1}" }`,
    [['value2', value2], ['value1', value1]],
    [{ value2 }, { value1 }]
  ])('should return an object according to the given parameter', (param) => {
    expect(parse(param as Parameters<typeof parse<string>>[0])).toEqual({ value2, value1 })
  })
})

describe('toJSObject', () => {
  it.for([
    [[initObject({ value2 }), initObject({ value1 })], [{ value2 }, { value1 }]],
    [initObject({ value2 }), { value2 }],
    [{ value2 }, { value2 }]
  ])('should convert an KObject and an Array of KObject to plain object', ([param, expected]) => {
    expect(toJSObject(param)).toEqual(expected)
  })
})

describe('KObject (coverage)', () => {
  it('keys, values and entries should not be cached: they follow direct changes to object', () => {
    const object = initObject<number>({ a: 1 })
    expect(object.keys).not.toBe(object.keys)
    object.object.b = 2
    expect([...object.keys()]).toEqual(['a', 'b'])
    expect([...object.values()]).toEqual([1, 2])
    expect([...object.entries()]).toEqual([['a', 1], ['b', 2]])
    expect(object.reset()).toBe(object)
  })

  it('_init and add should merge in place, keeping the same object', () => {
    const object = initObject<number>({ a: 1 })
    const inner = object.object
    object.add({ b: 2 })
    object._init({ c: 3 })
    expect(object.object).toBe(inner)
    expect(inner).toEqual({ a: 1, b: 2, c: 3 })
  })

  it('the constructor should copy the given object, not share it', () => {
    const plain: Record<string, number> = { a: 1 }
    const object = initObject(plain)
    object.add('b', 2)
    expect(plain).toEqual({ a: 1 })
  })

  it('_init should keep a __proto__ key as a plain key', () => {
    const object = initObject<unknown>({})
    object._init(JSON.parse('{"__proto__": {"polluted": true}}'))
    expect(Object.getPrototypeOf(object.object)).toBe(Object.prototype)
    expect(Object.keys(object.object)).toEqual(['__proto__'])
  })

  it('keys, values and entries should also work as methods, like master-library', () => {
    const object = initObject({ a: 1, b: 2 })
    expect([...object.keys()]).toEqual(['a', 'b'])
    expect([...object.values()]).toEqual([1, 2])
    expect([...object.entries()]).toEqual([['a', 1], ['b', 2]])
    expect(object.keys()).toBeInstanceOf(KArray)
    expect(Array.isArray(object.keys())).toBe(true)
  })

  it('keys should behave like its KArray when read as a property', () => {
    const object = initObject({ a: 1, b: 2 })
    expect(object.keys).toBeInstanceOf(KArray)
    expect(object.keys.length).toBe(2)
    expect(object.keys[0]).toBe('a')
    expect(object.keys.map(key => key.toUpperCase())).toEqual(initArray(['A', 'B']))
    expect('length' in object.keys).toBe(true)
    expect(object.keys.constructor).toBe(KArray)
    expect(JSON.stringify(object.keys)).toBe('["a","b"]')
    object.keys[2] = 'c'
    expect(object.keys()).toHaveLength(2)
  })

  it('_init should merge another object, like master-library', () => {
    const object = initObject({ a: 1 })
    object._init({ b: 2 })
    expect(object.object).toEqual({ a: 1, b: 2 })
    object._init(initObject({ a: 3 }))
    expect(object.object).toEqual({ a: 3, b: 2 })
    expect(object.get('b')).toBe(2)
    expect('b' in object).toBe(false)
  })

  it('_init should keep the latest value and never touch a member', () => {
    const object = initObject({ a: 1, map: 'value' })
    object._init({ a: 9, object: 'x' })
    expect(typeof object.map).toBe('function')
    expect(object.object).toEqual({ a: 9, map: 'value', object: 'x' })
    expect(object.get('a')).toBe(9)
  })

  it('add should add new keys from an object, a KObject or a key and a value', () => {
    const object = initObject<number>({ a: 1 })
    expect(object.add({ b: 2 })).toBe(object)
    object.add(initObject({ c: 3 })).add('d', 4)
    expect(object.object).toEqual({ a: 1, b: 2, c: 3, d: 4 })
    expect([...object.get('b', 'c', 'd') as KArray<number>]).toEqual([2, 3, 4])
    expect([...object.keys()]).toEqual(['a', 'b', 'c', 'd'])
  })

  it('add should throw when a key already exists, and add nothing', () => {
    const object = initObject<number>({ a: 1 })
    expect(() => object.add({ a: 9, b: 2 })).toThrow('Key sudah ada: a. Pakai set() untuk mengubah nilainya.')
    expect(() => object.add('a', 9)).toThrow('Key sudah ada: a.')
    expect(object.object).toEqual({ a: 1 })
    setLanguage('en')
    expect(() => object.add({ a: 9 })).toThrow('Key already exists: a. Use set() to change its value.')
    setLanguage('id')
  })

  it('keyOf should return undefined if the value is not found', () => {
    expect(initObject({ a: value1 }).keyOf(value2)).toBeUndefined()
  })

  it('should not overwrite its own members with keys of the same name', () => {
    const object = initObject({ get: value1 })
    expect(typeof object.get).toBe('function')
    expect(object.object.get).toBe(value1)
  })
})

describe('ConvertedValue', () => {
  // ConvertedValue tests the literal 'KArray' (for WebStorm): it must stay the value of kArray
  it('should test the value of kArray', () => {
    expectTypeOf<typeof kArray>().toEqualTypeOf<'KArray'>()
    expectTypeOf(initObject({ a: [1] }).convertValueAs(kArray)).toEqualTypeOf<KObject<KArray<number>>>()
    expectTypeOf(initObject({ a: [1] }).convertValueAs(kObject)).toEqualTypeOf<KObject<KObject<number>>>()
  })
})
