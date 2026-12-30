# MB-Shell Formatting System
The formatting system consists of different interfaces allowing a versatile use of formatting when using setLogs

## `setLogs()`
This function prints logs as well as formatting it in a specific way as specified by the included objects
  
Here is a basic example of how this works:
```ts
setLogs(logs=>[...logs,/*formatting objects go here*/]);
//      ^^^^   ^^^^^^^^
//    Cur Log  Spread Cur. Log
```

## `type ColorName`
The available color presets names (strings) including the following:  
Black, BrightBlack, Gray, DarkGray, BrightGray, White, BrightWhite, Blue, DarkBlue, BrightBlue, Green, DarkGreen, BrightGreen, Cyan, DarkCyan, BrightCyan, Red, DarkRed, BrightRed, Orange, DarkOrange, BrightOrange, Magenta, DarkMagenta, BrightMagenta, Yellow, DarkYellow, BrightYellow, Transparent

Example:  
```ts
setLogs(logs=>[...logs, {t:"l",m:"some profound text goes here",clr:"DarkBlue"}]);
//                      ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
//                      Formatting object, more on that later
//                                                            Notice the clr object
```

## `type HexColor`
The type allowing a hexcode to be used as a color; Format: "#012345"

Example:
```ts
setLogs(logs=>[...logs, {t:"l",m:"some profound text goes here",clr:"#1212ac"}]);
//                                                              ^^^^^^^^^^^^^^^
//                                                              Example Hexcode
```

## `type Color`
Either a HexColor or ColorName, used in the `clr` or `bg` keys for objects which inherit values from `LogMessageBase`

## `interface LogBase`
The base interface for any logs, containing only the `t` (type) key, the permitted values for the `t` key are:
`"l"` (LogMessage), `"nl"` (NewLine), `"i"` (Icon), `"c"` (Component)

## `interface LogMesssageBase extends LogBase`
This is the interface derived from LogBase, intended to be used with interfaces LogMessage, Component, and Icon (not NewLine)
```ts
interface LogMessageBase extends LogBase{
    clr?:Color;
    bg?: Color;
}
```
The `clr` key (which can be null) represents  the foreground color
The `bg` key (which can also be null) represents the bacground color

These are both of the color type meaning they can be either a ColorName or HexColor

## `interface NewLine extends LogBase`
```ts
interface NewLine extends LogBase{
    t:"nl";
}
```
This is used exclusively for line breaks, as denoted by "nl" which was mentioned above

Example:
```ts
setLogs(logs=>[...logs, {t:"l",m:"words",clr:"#1212ac"},
    {t:"nl"},{t:"l",m:"more words", clr:"#1212ac"}]);
//  ^^^^^^^^
//  Newline Char
```

## `interface Icon extends LogMessageBase`
```ts
interface Icon extends LogMessageBase {
    t:"i";
    i:IconDefinition;
}
```

This interface is used to represent an icon, as denoted by the "i"

Example
```ts
setLogs(logs=>[...logs, {t:"l",m:"Archlinux", clr:"Blue"},{t:"i",i:"arch-linux"}]);
```

## `interface Component extends LogMessageBase`
```ts
interface Component extends LogMessageBase {
    t:"c";
    c:ReactElement;
}
```
This interface is used to represent a React Component, as denoted by the "c"

Example:
```ts
setLogs(logs=[...logs, {t:"c",c:<>{/*a jsx component*/}</>
```

## `interface LogMessage extends LogMessageBase`
```ts
interface LogMessage extends LogMessageBase {
    t:"l";
    m:string;
    bold?:boolean;
    italic?:boolean;
    underline?:boolean;
}
```
This interface is used to represent a Log Message, as denoted by the "l"
`m` Refers to the message
`bold?` Refers to a nullable key determining whether the text is bold or not (defaults to false)
`italic?` Refers to a nullable key determining whether the text is italicized or not (defaults to false)
`underline?` Refers to a nullable key determining whether the text is underlined or not (defaults to false)

Example:
```ts
setLogs(logs=[...logs,{t:"l",m:"words",italic:"true"}])
```
Notice how not all keys need to be used, hence why they are nullable