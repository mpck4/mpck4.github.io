---
layout: post
title: "[Room Name] Writeup"
date: YYYY-MM-DD
categories: [TryHackMe]
tags: [writeup]
---

Technical overview for the Compiled TryHackMe room. Room here: [[room url]](https://tryhackme.com/room/compiled)

## Ghidra

Open Ghidra and import the binary!

Navigate to the main function, unlike the other rev-engineering project i've done, there seems to be no hidden trickery.
picture

This the main function, let me walk through the logic:

We define a int `iVar1`, and a 32 bit buffer named `local_28`.

From here, we:

- Ask the user for the password in stdout
- use isoc99_scanf to check user input
  - then compare the input to `local_28`
- `iVar1` checks if `local_28` is equal to the variable `__dso_handle`
    - `iVar1` gets set to 1 if `False`

Now our logic:
- if `iVar1` is `False` / 1
  - Then prints "Try Again!"

```c
iVar1 = strcmp(local_28,"_init");
```
this line compares the stuff in `local_28` + "_init" together as an entire string
- (this is where I found the flag logic!)

- if `True` / 0
  - print "correct"

### Logic explanation:

For this, I had to trace what scanf did when getting the special token `%s`.

sscanf manpage:


and what the %s does:


Now, this tells us that:
- we accept a string of characters until we hit a whitespace character, and then we terminate the string with a null byte.
- so, when checking for the answer, the function is asking for:

`local_28` + "_init"

So, with what we have learned lets try it out

Nice!

---

Thank you for reading, this was another interesting box done on my journey of RE improvements.