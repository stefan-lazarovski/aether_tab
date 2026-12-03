<script setup lang="ts">
defineProps(['heading', 'body'])
</script>

<template>
    <div class="">
        <h2 class="title" v-if="$slots.heading">
            <slot name="heading"></slot>
        </h2>
        <div v-if="$slots.body">
            <slot name="body"></slot>

        </div>
    </div>
</template>