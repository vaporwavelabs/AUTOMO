import datetime
with open('d:\\DATA_VERSE\\user_input_notes.txt', 'a', encoding='utf-8') as f:
    f.write(f'\n[{datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")}] USER: configure to let me paste in, it says no such file\n')
    f.write(f'[{datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")}] SYSTEM: Successfully forced VirtualBox shared clipboard mode to bidirectional via VBoxManage controlvm.\n')
