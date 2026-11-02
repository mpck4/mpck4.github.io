---
layout: post
title: "Compiled Writeup"
date: 2026-11-01
categories: [TryHackMe]
tags: [writeup, thm]
---

Technical overview for the Compiled TryHackMe room. Room here: [[room url]](https://tryhackme.com/room/compiled)

## Ghidra

Open Ghidra and import the binary!

Navigate to the main function, unlike the other rev-engineering project i've done, there seems to be no hidden trickery.

<img width="279" height="246" alt="image" src="https://github.com/user-attachments/assets/d41254ba-c2ed-4b2a-82e8-df8a6cd98ae5" />
<img width="891" height="631" alt="image" src="https://github.com/user-attachments/assets/60d7c09e-0228-4dde-afe5-4626a57c9b28" />

This the main function, let me walk through the logic:

We define a int `iVar1`, and a 32 byte buffer named `local_28`.

From here, we:

- Ask the user for the password in stdout
- use isoc99_scanf (scanf) to check user input
  - then put the input into `local_28`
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

<img width="1068" height="558" alt="image" src="https://github.com/user-attachments/assets/ff59e5fb-9fef-4039-9aa4-f5c94ddc286e" />

and what the %s does:

<img width="1075" height="151" alt="image" src="https://github.com/user-attachments/assets/23e14c0f-6e7e-4661-9a7b-e8a330adb083" />

Now, this tells us that:
- `scanf` matches the literal and discards it, then `%s` stores everything after it (up to whitespace) in `local_28`.
- Since `local_28` must equal exactly `_init`, the password is:

`"local_28"` + "_init"

So, with what we have learned lets try it out:

<img width="556" height="89" alt="image" src="https://github.com/user-attachments/assets/473b1864-c2ba-43ad-9ddc-b0024454f9c8" />

Nice!

---

Thank you for reading, this was another interesting box done on my journey of RE improvements.
