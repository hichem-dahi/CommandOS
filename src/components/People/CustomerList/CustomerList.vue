<template>
  <div class="card border-0 shadow-none rounded-1 mb-25">
    <div class="card-body p-xl-40">
      <div class="table-responsive style-three">
        <table class="table text-nowrap align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0">
                <div class="form-check checkbox">
                  <input class="form-check-input" type="checkbox" id="test_1" />
                  <label class="form-check-label" for="test_1">
                    NAME
                    <img
                      class="ms-2"
                      src="../../../assets/img/icons/up-down-aroow.svg"
                      alt="Image"
                    />
                  </label>
                </div>
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                PHONE
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                ADDRESS
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                NIF
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                NIS
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                ART
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 pe-0">ACTION</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="client in clients" :key="client.id">
              <td class="shadow-none fw-normal text-black title ps-0">
                <div class="d-flex align-items-center product-item">
                  <div class="form-check checkbox style-three me-25">
                    <input class="form-check-input" type="checkbox" id="test_2" />
                    <label class="form-check-label" for="test_2"> </label>
                  </div>
                  <span class="fs-14 fw-semibold text-optional"> {{ client.name }} </span>
                </div>
              </td>

              <!-- PHONE -->
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ client.phone ?? '—' }}
              </td>

              <!-- ADDRESS -->
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ client.address ?? '—' }}
              </td>

              <!-- NIF -->
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ client.nif ?? '—' }}
              </td>

              <!-- NIS -->
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ client.nis ?? '—' }}
              </td>

              <!-- ART -->
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ client.art ?? '—' }}
              </td>

              <!-- ACTIONS -->
              <td class="shadow-none lh-1 text-end pe-0">
                <div class="button-group d-flex flex-wrap align-items-center">
                  <a href="javascript:void(0)" title="View" @click="$emit('view', client)">
                    <img src="../../../assets/img/icons/eye.svg" alt="View" />
                  </a>

                  <a href="javascript:void(0)" title="Edit" @click="$emit('edit', client)">
                    <img src="../../../assets/img/icons/edit.svg" alt="Edit" />
                  </a>

                  <a
                    href="javascript:void(0)"
                    class="delete-btn"
                    title="Delete"
                    @click="$emit('delete', client)"
                  >
                    <img src="../../../assets/img/icons/close.svg" alt="Delete" />
                  </a>
                </div>
              </td>
            </tr>

            <!-- EMPTY STATE -->
            <tr v-if="!clients.length">
              <td colspan="8" class="text-center py-4 text-muted">No clients found</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="row pb-45 align-items-center">
    <div class="col-sm-6">
      <div
        class="d-flex flex-wrap align-items-center justify-content-center justify-content-sm-start page-unit"
      >
        <span class="fs-13">Showing product per page</span>
        <select class="text-title border-0 fs-14 bg-transparent">
          <option value="0">10</option>
          <option value="1">20</option>
          <option value="2">30</option>
        </select>
      </div>
    </div>
    <div class="col-sm-6 text-sm-end text-center">
      <ul class="page-nav list-style">
        <li>
          <a href="#">
            <img src="../../../assets/img/icons/left-arrow-purple.svg" alt="Image" />
          </a>
        </li>
        <li><a href="#" class="active">1</a></li>
        <li><a href="#">2</a></li>
        <li><a href="#">3</a></li>
        <li>
          <a href="#">
            <img src="../../../assets/img/icons/right-arrow-purple.svg" alt="Image" />
          </a>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Tables } from '@/types/database.types'
const props = defineProps<{ clients: Tables<'organizations'>[] }>()
</script>
