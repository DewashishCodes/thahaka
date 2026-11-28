# Generates synthetic test speech with the built-in Windows voice (no personal audio): speech.wav and haha.wav.
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$s.SetOutputToWaveFile("$PSScriptRoot\speech.wav", $fmt)
$s.Speak("Good evening everyone. So I moved to Bangalore last year, and the traffic is so bad that I learned a new language on the way to office. My mother thinks stand up comedy means going to the gym. Mummy, I stand up in office meetings too.")
$s.SetOutputToWaveFile("$PSScriptRoot\haha.wav", $fmt)
$s.Rate = 3
$s.Speak("ha ha ha ha ha ha ha ha ha ha. ha ha ha ha ha ha ha ha.")
$s.Dispose()
