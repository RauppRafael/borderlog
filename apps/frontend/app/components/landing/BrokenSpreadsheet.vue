<script setup lang="ts">
// Stylized broken spreadsheet for the "Why not a spreadsheet" section.
// Pure visual decoration, no real data, no translation needed for cell content.
// The slight rotation and the #REF! / #VALUE! errors make the point that
// hand-rolled tracking falls apart fast.
</script>

<template>
  <div class="relative">
    <div class="absolute -inset-2 bg-stone-200/30 dark:bg-stone-800/30 rounded-lg -rotate-1" />
    <div class="relative font-mono text-xs sm:text-sm bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-md shadow-xl overflow-hidden -rotate-[1.5deg]">
      <!-- Title bar -->
      <div class="flex items-center gap-1.5 px-3 py-2 bg-stone-100 dark:bg-stone-800 border-b border-stone-300 dark:border-stone-700">
        <div class="size-2.5 rounded-full bg-red-400" />
        <div class="size-2.5 rounded-full bg-amber-400" />
        <div class="size-2.5 rounded-full bg-emerald-400" />
        <span class="ml-2 text-stone-500 dark:text-stone-400 text-[10px] sm:text-xs">travel-days.xlsx</span>
      </div>

      <!-- Header row -->
      <div class="grid grid-cols-[3rem_1fr_4rem_5rem] bg-stone-50 dark:bg-stone-800/50 border-b border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400">
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 text-center font-semibold">
          A
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 font-semibold">
          B
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 font-semibold">
          C
        </div>
        <div class="p-2 font-semibold">
          D
        </div>
      </div>

      <!-- Data rows -->
      <div class="grid grid-cols-[3rem_1fr_4rem_5rem] border-b border-stone-200 dark:border-stone-700">
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-500 text-center">
          1
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700">
          Country
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700">
          Days
        </div>
        <div class="p-2">
          Until 183
        </div>
      </div>

      <div class="grid grid-cols-[3rem_1fr_4rem_5rem] border-b border-stone-200 dark:border-stone-700">
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-500 text-center">
          2
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700">
          PT
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 tabular-nums">
          124
        </div>
        <div class="p-2 tabular-nums">
          59
        </div>
      </div>

      <div class="grid grid-cols-[3rem_1fr_4rem_5rem] border-b border-stone-200 dark:border-stone-700">
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-500 text-center">
          3
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700">
          DE
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 tabular-nums">
          167
        </div>
        <div class="p-2 text-red-600 dark:text-red-400 font-semibold">
          #REF!
        </div>
      </div>

      <div class="grid grid-cols-[3rem_1fr_4rem_5rem] border-b border-stone-200 dark:border-stone-700">
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-500 text-center">
          4
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 line-through opacity-60">
          ES
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 tabular-nums line-through opacity-60">
          73
        </div>
        <div class="p-2 text-stone-400 italic">
          ?
        </div>
      </div>

      <div class="grid grid-cols-[3rem_1fr_4rem_5rem]">
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-500 text-center">
          5
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 italic text-stone-400">
          ???
        </div>
        <div class="p-2 border-r border-stone-200 dark:border-stone-700 text-red-600 dark:text-red-400 font-semibold">
          #VALUE!
        </div>
        <div class="p-2 text-red-600 dark:text-red-400 font-semibold">
          #N/A
        </div>
      </div>
    </div>
  </div>
</template>
