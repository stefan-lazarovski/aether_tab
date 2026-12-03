<template>
    <button class="btn btn-primary">
        <slot/>
    </button>
</template>
<style scoped lang="scss">
%btn {
    font-size: 15px;
    line-height: 1;
    display: inline-block;
    padding: max(0.5rem, 0.6vw) max(1rem, 1.5vw);
    cursor: pointer;
    border: 2px solid transparent;
    transition: .15s all ease-in-out;
}

.btn-primary {
    @extend %btn;
    background-color: var(--primary);
    color: white;

    &:hover {
        background-color: var(--primary-darker);
    }
}
</style>