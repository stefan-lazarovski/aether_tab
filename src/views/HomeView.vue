<script setup lang="ts">
import { ref, onMounted } from 'vue'
import Panel from '../components/Panel.vue'

const classes = ref('green');

function update() {
    // console.log('hi there');
    // alert('button clicked');
    classes.value === 'red' ? 'green' : 'red'
}
</script>

<template>
  <main>
    <!-- <TheWelcome /> -->
    <section class="hero-banner hasOverlay">
    <img src="/images/cover3.webp" alt="About us" class="bg-cover">
        <div class="container mx-auto h-full flex items-center">
            <div class="content text-white">
                <h1 class="mb-5">Lorem ipsum dolor, sit amet consectetur adipisicing.</h1>
                <p class="mb-10">Lorem ipsum dolor sit amet consectetur adipisicing elit. Reprehenderit dolores incidunt laborum architecto.</p>
                <div class="cta-group flex flex-col md:flex-row gap-5">
                    <button class="btn btn-primary" v-on:click="update" :class="classes">Register</button>
                    <BaseButton>Some Button</BaseButton>
                    <RouterLink to="/contact" class="btn btn-primary">Contact</RouterLink>
                </div>
            </div>
        </div>
    </section>
    <section class="section-padding--y my-[20vw]">
        <div class="container">
            <div class="content">
                <panel>
                    <template v-slot:heading class="mb-10">This is my heading</template>
                    <template v-slot:body>
                        <h4 class="mb-5">Lorem Ipsum</h4>
                        <p>Lorem ipsum dolor sit amet consectetur, adipisicing elit. Qui tempora culpa, consequatur debitis quia laboriosam nisi delectus suscipit est minima, unde modi iusto dignissimos! Atque ipsa numquam commodi, exercitationem inventore magnam a debitis repellat quo in eaque totam assumenda! Aspernatur eveniet amet consequatur ipsa dignissimos impedit illo fugiat. Earum repudiandae in facilis dolore repellendus veniam.</p>
                    </template>
                </panel>
            </div>
        </div>
    </section>
  </main>
</template>
<style scoped lang="scss">
.hero-banner {
    height: 100vh;
    background-image: linear-gradient(125deg, var(--dark), var(--primary-darker));
}
.hero-banner {
    position: relative;
    // padding: max(4rem, 7vw);
    height: 100vh;

    .bg-cover {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        pointer-events: none;
        user-select: none;
    }
}
</style>