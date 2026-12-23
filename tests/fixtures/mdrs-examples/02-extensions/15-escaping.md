````mdrs
Write `${name}` to insert a variable and `$$x^2$$` for math.

```mdrs
:::note
This callout is shown as source.
:::
```
````

```mdrs
:::verbatim
${not_a_variable} $$not math$$ <b>not bold</b>
:::
```

```mdrs
::::verbatim
:::note
A callout shown as source.
:::
::::
```

```mdrs
:::define
name: "MDRS"
:::

Write \${name} to get ${name}, and \${if flag} stays as written.
```
