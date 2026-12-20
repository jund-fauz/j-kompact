KArray:

- fungsi 'slice()' & variasinya diganti jadi 'cut*()' utk membedakan dg slice() asli yg one-based index

- sliceByValue() -> cutBetween()

- getValueWhere() -> where()

- getValuesExcept() -> except()

- Options { useWrap, isZeroBasedIndex } di README.md fungsi extract() KArray. HARUSNYA SETIAP ada parameter options, WAJIB dijelaskan detil per parameter nya itu untuk apa

- flatPush() WAJIB dijelaskan perbedaan perilakunya dengan push() biasa. Apalagi di README: use change() and flatPush() for the in-place versions., utk flatPush(), itu menyesatkan, krn push() sendiri sudah in place/mutable.

- tandai getOptions sebagai @internal

  

  KObject:

- getKeyByValue(value) -> keyOf(value)

- kok add() diganti _init()??

- reEntries() -> map()

- map() -> mapToArray()

- toJSObject(value)	A KObject, or a list of them, as plain objects. ?? blm jelas. dokumentasi WAJIB menjelaskan SEMUA fungsionalitas tiap function tanpa ftur tersembunyi satupun. catat di note

-  Method	Result
  toCamelCase()	'nama lengkap' → 'namaLengkap'
  normalizeFromCamelCase(mode = Capitalize)	'namaLengkap' → 'Nama lengkap'; LowerCase → 'nama lengkap', UpperCase → 'NAMA LENGKAP'. ini jg blm jelas.

- endWith(...values)	endsWith() for several values, with { logic, caseInsensitive } last. lagi.

- .toString(param)	JSON.stringify(param). gk sesimple itu lho!!

- 

Note:

- -> = diganti jadi
